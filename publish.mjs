import {execFileSync} from 'node:child_process'
import {createCipheriv,createHash,pbkdf2Sync,randomBytes} from 'node:crypto'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const [apk,passFile,option] = process.argv.slice(2)
if (!apk || !passFile) throw Error('node publish.mjs <signed.apk> <password-file>')
const tools = process.env.ANDROID_BUILD_TOOLS || join(process.env.ANDROID_HOME,'build-tools','36.0.0')
const run = (cmd,args) => execFileSync(cmd,args,{encoding:'utf8',maxBuffer:8*1024*1024})
const cert = run(join(tools,'apksigner'),['verify','--print-certs',apk])
if (!cert.includes('SHA-256 digest: cf4cfc937104060f4a3c1f4bdd6986eb126e9b39e3e658e33584a00b5530af1c')) throw Error('서명 인증서를 확인하세요.')
const info = run(join(tools,'aapt'),['dump','badging',apk])
const match = info.match(/^package: name='kr\.co\.kgcsoft\.shelter\.manager' versionCode='(\d+)' versionName='([\d.]+)'/)
if (!match || info.includes('application-debuggable')) throw Error('Manager Release APK를 지정하세요.')
const [,build,version]=match
const repo='kcgsoft/move_care_download_page'
const previous=JSON.parse(run('gh',['api','repos/'+repo+'/releases','--jq','[.[] | select(.draft==false and .prerelease==false) | .tag_name]']))
if(previous.some(tag=>Number(tag.split('-').at(-1))>=Number(build))) throw Error('빌드 번호를 올려 주세요.')
const password=readFileSync(passFile,'utf8').trim()
const shortPin = option === '--allow-short-pin' && /^\d{4}$/.test(password)
if(password.length<12 && !shortPin) throw Error('12자 이상의 배포 전용 비밀번호가 필요합니다.')
if(shortPin) console.warn('네 자리 PIN은 공개 파일에서 쉽게 추측할 수 있습니다.')
const raw=readFileSync(apk)
const salt=randomBytes(16),key=randomBytes(32)
const b64=data=>data.toString('base64')
function seal(bytes,secret){
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',secret,iv)
  return Buffer.concat([iv,cipher.update(bytes),cipher.final(),cipher.getAuthTag()])
}
const iterations=600000
const wrapped=seal(key,pbkdf2Sync(password,salt,iterations,32,'sha256'))
const data=seal(raw,key)
const meta={build,version,bytes:raw.length,salt:b64(salt),iterations,wrapped:b64(wrapped),sha256:createHash('sha256').update(raw).digest('hex')}
const dir=mkdtempSync(join(tmpdir(),'shelter-'))
try{
  const file=join(dir,'manager.bin'), manifest=join(dir,'release.json')
  writeFileSync(file,data)
  writeFileSync(manifest,JSON.stringify(meta))
  console.log(run('gh',['release','create','v'+version+'-'+build,'--repo',repo,'--target','main','--title','쉼터 매니저 '+version+' ('+build+')','--notes','Android 설치 페이지 https://kcgsoft.github.io/move_care_download_page/',file,manifest]))
  run('gh',['workflow','run','pages.yml','--repo',repo,'--ref','main'])
  console.log('배포 진행 상황 https://github.com/kcgsoft/move_care_download_page/actions')
}finally{rmSync(dir,{recursive:true,force:true})}
