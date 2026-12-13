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

Start the web app at the repository root with `npm run dev`, then launch an Android emulator. Emulator networking uses `http://10.0.2.2:3000` by default.

The API-backed flow needs a migrated database, a provisioned account, and a provisioned mobile OAuth client. Set `CAMPUSOS_MOBILE_REDIRECT_URI=com.campusos.app:/oauth2redirect` in the web environment and run `npm run auth:provision-mobile` against that ready database. Then run:

```powershell
flutter run `
  --dart-define=API_BASE_URL=http://10.0.2.2:3000 `
  --dart-define=CAMPUSOS_OAUTH_CLIENT_ID=<operator-provisioned-client-id>
```

The OAuth flow uses the system browser, authorization code + PKCE, Bearer access tokens, secure token storage, refresh, and token revocation on logout. Never put credentials or a client secret in the app; native clients are public clients.

## Environments

Release builds are configured with `PROD_API_BASE_URL` (HTTPS) and `OAUTH_CLIENT_ID`; a release build that lacks them or points at localhost/emulator/private hosts shows a safe configuration error instead of starting. Development still accepts `API_BASE_URL` and `CAMPUSOS_OAUTH_CLIENT_ID`. All are compile-time `--dart-define` values. Development defaults to the Android emulator host. Production builds must set an HTTPS API URL and the production public client ID.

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
flutter test integration_test/ -d <emulator-id>
```

To install the debug APK on a running emulator use `flutter install`. Integration tests run against an Android emulator; `flutter test` covers unit, widget, and contract checks.

Small and large emulator captures for task, schedule, calendar, profile, and settings screens are in `screenshots/`.

## Release signing

The upload keystore lives outside version control; its passwords are private. Local values go in an untracked `android/key.properties` (the Android module's `android/key.properties` when the working directory is the Flutter project root). Never commit `key.properties`, keystores, signing passwords, OAuth tokens, or production secrets.

Build a signed release from the repository root with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-release.ps1
```

The script runs analyze and tests, builds the APK with the production dart-defines, prints its SHA-256 and size, and verifies the signing certificate against the owner's fingerprint. It fails instead of falling back to the debug key.

## Push notifications

The client abstraction lives in `lib/core/push/push_service.dart`. Firebase code is not included yet: the owner must provide the Firebase configuration first, and the backend device-token endpoint is tracked in issue #277.
