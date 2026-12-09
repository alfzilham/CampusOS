# CampusOS for Android

The Flutter project root is this directory. Flutter stable 3.50 or newer and Android SDK 36 or newer are required.

## Setup

From `android/` run:

```powershell
flutter pub get
flutter doctor -v
```

The app ID is `com.campusos.app`. It was selected because this repository does not define a product domain; confirm it before publishing, because Android application IDs are permanent after release.

## Run locally

Start the web app at the repository root with `npm run dev`, then launch an Android emulator. Emulator networking uses `http://10.0.2.2:3000` by default. For local demo data, run:

```powershell
flutter run --dart-define=CAMPUSOS_DEMO_MODE=true
```

Demo records are fictional and remain local to the app. For the API-backed flow, the Next.js app needs a migrated database, a provisioned account, and a provisioned mobile OAuth client. Set `CAMPUSOS_MOBILE_REDIRECT_URI=com.campusos.app:/oauth2redirect` in the web environment and run `npm run auth:provision-mobile` against that ready database. Then run:

```powershell
flutter run `
  --dart-define=API_BASE_URL=http://10.0.2.2:3000 `
  --dart-define=CAMPUSOS_OAUTH_CLIENT_ID=<operator-provisioned-client-id>
```

The OAuth flow uses the system browser, authorization code + PKCE, Bearer access tokens, secure token storage, refresh, and token revocation on logout. Never put credentials or a client secret in the app; native clients are public clients.

## Environments

Release builds are configured with `PROD_API_BASE_URL` (HTTPS) and `OAUTH_CLIENT_ID`; a release build that lacks them, points at localhost/emulator/private hosts, or enables demo mode shows a safe configuration error instead of starting. Development still accepts `API_BASE_URL` and `CAMPUSOS_OAUTH_CLIENT_ID`, and `CAMPUSOS_DEMO_MODE` (debug/profile only). All are compile-time `--dart-define` values. Development defaults to the Android emulator host. Production builds must set an HTTPS API URL and the production public client ID. Do not enable demo mode in a production artifact.

Cleartext traffic is allowed only in the Android debug source set, and only for `10.0.2.2`. The release manifest has no cleartext exception.

## Assets

The adaptive launcher icon and Android 12 splash screen are generated from `assets/branding/logo-mark.png` using `flutter_launcher_icons` and `flutter_native_splash`:

```powershell
dart run flutter_launcher_icons
dart run flutter_native_splash:create
```

## Checks and build

From `android/`:

```powershell
dart format .
flutter analyze
flutter test
flutter build apk --debug
flutter test integration_test/ -d <emulator-id> --dart-define=CAMPUSOS_DEMO_MODE=true
```

To install the debug APK on a running emulator use `flutter install`. Integration tests run against an Android emulator; `flutter test` covers unit, widget, and contract checks.

Small and large emulator captures for task, schedule, calendar, profile, and settings screens are in `screenshots/`.

## Release signing

Create an upload keystore outside version control and keep its passwords private. Add local values to an untracked `android/key.properties` file and wire a release signing config in `android/app/build.gradle.kts` before producing a release build. Do not commit `key.properties`, keystores, signing passwords, OAuth tokens, or production secrets. The generated release build currently uses no production signing configuration.
