# 쉼터 매니저 Android 설치 페이지

[설치 페이지](https://kcgsoft.github.io/move_care_download_page/)에서 배포 비밀번호를 입력하면 브라우저에서 APK를 복호화하고 SHA-256을 확인한 뒤 저장합니다.

## 새 버전 올리기

Node.js 20 이상, GitHub CLI, Android SDK 빌드 도구가 필요합니다. `gh auth status`에서 저장소 쓰기와 Actions 실행 권한이 있는 계정을 확인하세요. 기본 빌드 도구 위치는 `$ANDROID_HOME/build-tools/36.0.0`이며 `ANDROID_BUILD_TOOLS`로 바꿀 수 있습니다.

1. 기존 인증서로 서명하고 빌드 번호를 올린 Manager Release APK를 준비하세요.
2. 배포용 비밀번호를 저장소 밖의 파일에 한 줄로 저장하세요. 무작위 16자 이상을 권장합니다. 앱 로그인 비밀번호와 별개로 관리하세요.
3. 이 저장소의 루트에서 아래 두 경로를 실제 파일 경로로 바꿔 실행하세요.

```sh
node publish.mjs "/path/to/manager.apk" "/path/to/password.txt"
```

네 자리 숫자로 배포할 때만 명령 끝에 `--allow-short-pin`을 추가하세요. 비밀번호는 파일에서 읽습니다.

스크립트는 패키지명, 서명 인증서, 디버그 여부와 빌드 번호를 검사합니다. 로컬에서 AES-256-GCM으로 암호화한 파일과 버전 정보를 GitHub Releases에 올린 뒤 main에서 배포를 시작합니다. 원본 APK와 비밀번호 파일은 공개 저장소에 올리지 마세요.

4. [Actions](https://github.com/kcgsoft/move_care_download_page/actions/workflows/pages.yml)에서 성공을 확인하고 설치 페이지에서 버전과 실제 다운로드를 확인하세요. 업로드 후 배포만 실패했다면 같은 화면에서 **Run workflow → main**으로 다시 실행하세요.
5. Firebase Remote Config의 `manager_update_url`은 위 설치 페이지 주소로 유지합니다. 강제 업데이트가 필요할 때만 `manager_min_version_code`에 배포한 정수 빌드 번호를 게시하세요. 0은 해제입니다.

## 운영 참고

- 비밀번호는 브라우저 내부에서만 사용합니다. 암호화된 파일은 공개되므로 짧거나 쉽게 추측할 수 있는 비밀번호는 피하세요.
- 새 배포에 새 비밀번호 파일을 지정해도 기존 릴리스의 암호화 파일에는 기존 비밀번호가 적용됩니다. 이미 다운로드한 APK의 재전달은 제한할 수 없습니다.
- 설치 페이지 수정 시 main에 반영하고 위 Actions에서 직접 배포하세요. 항상 최신 정식 릴리스를 사용합니다.
