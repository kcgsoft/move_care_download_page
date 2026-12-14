const field = document.querySelector('#password')
const eye = document.querySelector('#eye')
const button = document.querySelector('#download')
const label = button.querySelector('span')
const statusText = document.querySelector('#status')
let release

function statusMessage(message, error = false) {
  statusText.textContent = message
  statusText.classList.toggle('error', error)
}

eye.onclick = () => {
  const show = field.type === 'password'
  field.type = show ? 'text' : 'password'
  eye.setAttribute('aria-pressed', String(show))
  eye.setAttribute('aria-label', show ? '비밀번호 숨기기' : '비밀번호 표시')
}

async function load() {
  try {
    if (!crypto.subtle) throw Error()
    const response = await fetch('release.json', { cache: 'no-store' })
    if (!response.ok) throw Error()
    release = await response.json()
    document.querySelector('#version').textContent =
      'v' + release.version + '  ·  ' + (release.bytes / 1000000).toFixed(1) + ' MB'
    document.querySelector('#digest').textContent = release.sha256
    button.disabled = false
  } catch {
    document.querySelector('#version').textContent = '버전 확인 실패'
    statusMessage('Chrome에서 페이지를 다시 열어 주세요.', true)
  }
}

const decode = text => Uint8Array.from(atob(text), c => c.charCodeAt(0))
const decrypt = (key, bytes) => crypto.subtle.decrypt(
  {name: 'AES-GCM', iv: bytes.subarray(0, 12)}, key, bytes.subarray(12)
)

document.querySelector('form').onsubmit = async event => {
  event.preventDefault()
  if (button.disabled) return
  button.disabled = true
  label.textContent = '비밀번호 확인 중…'
  statusMessage('')
  let unlocked = false
  try {
    const source = await crypto.subtle.importKey('raw', new TextEncoder().encode(field.value.trim()), 'PBKDF2', false, ['deriveKey'])
    const wrappingKey = await crypto.subtle.deriveKey({
      name: 'PBKDF2', salt: decode(release.salt), iterations: release.iterations, hash: 'SHA-256'
    }, source, {name: 'AES-GCM', length: 256}, false, ['decrypt'])
    const rawKey = await decrypt(wrappingKey, decode(release.wrapped))
    unlocked = true
    field.value = ''
    const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt'])
    label.textContent = '설치 파일 받는 중…'
    const response = await fetch('manager-' + release.build + '.bin')
    if (!response.ok) throw Error()
    const encrypted = new Uint8Array(await response.arrayBuffer())
    label.textContent = '설치 파일 확인 중…'
    const apk = await decrypt(key, encrypted)
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', apk))
    if (Array.from(hash, x => x.toString(16).padStart(2,'0')).join('') !== release.sha256) throw Error()
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([apk], {type: 'application/vnd.android.package-archive'}))
    link.download = 'manager-' + release.version + '-' + release.build + '.apk'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 120000)
    statusMessage('다운로드가 끝나면 ' + link.download + ' 파일을 열어 주세요.')
  } catch {
    statusMessage(unlocked ? '파일을 받지 못했어요. 새로고침 후 다시 시도해 주세요.' : '비밀번호를 확인해 주세요.', true)
    field.focus()
  } finally {
    label.textContent = 'APK 다운로드'
    button.disabled = false
  }
}
load()
