# Fanmire

Fanmire is a creator-and-community social app built with the existing React Native CLI project. The Android app uses on-device demo data and AsyncStorage; it does not collect real payments or provide production authentication. Seeded accounts, posts, creator profiles and communities are sample content, not live users or server-backed activity. Local interactions are not sent to other users.

## Run on Android

Install dependencies once with `npm install`. Enable Wireless debugging on the Android phone and pair/connect it from PowerShell:

```powershell
adb pair <phone-ip>:<pairing-port>
adb connect <phone-ip>:<debugging-port>
adb devices
adb reverse tcp:8082 tcp:8082
```

In the project root, start Metro in one terminal:

```powershell
npm start
```

Then build and launch the app from a second terminal:

```powershell
npm run android
```

The Metro server uses port `8082`. To build without installing on a device, run `.\gradlew.bat assembleDebug` from the `android` directory.

Demo sign-in: `alex@example.com` / `welcome123`. You can also create a local demo account or explore as a guest. Demo credentials and app data are stored on-device and are not secure authentication.

## App structure

- `App.tsx` — app shell, navigation, screens, and UI interactions
- `src/components/` — reusable fields, cards, buttons, and empty/loading states
- `src/data/` — realistic seed content
- `src/services/api.ts` — local domain services and backend integration seam
- `src/storage/` — persistent AsyncStorage repository
- `src/types/` — application data contracts

The API base URL is centralized in `src/services/api.ts`. A remote backend, password reset email delivery, media uploads, push notifications, and payment processing are not connected in this demo.

## Android release APK

Release builds bundle the JavaScript and Metro-managed assets in the APK and do not require Metro, localhost, a development computer, or ADB to run. The current backend URL is intentionally unset; authentication, posts, comments, follows, communities, notifications, and memberships are local-only. Password reset email, cross-device synchronization, media uploads, push delivery, and real membership payments require backend or external services. Sample images use remote image URLs and therefore need internet access to load.

Release signing uses a separate upload key, never the Android debug key. Put `keystore.properties` in the `android` directory (it is ignored by Git), with:

```properties
storeFile=app/fanmire-upload.keystore
storePassword=<your store password>
keyAlias=<your key alias>
keyPassword=<your key password>
```

Keep the keystore and properties file backed up securely; losing the key can prevent future updates from being installed over this signed APK. Alternatively, set `FANMIRE_UPLOAD_STORE_FILE`, `FANMIRE_UPLOAD_STORE_PASSWORD`, `FANMIRE_UPLOAD_KEY_ALIAS`, and `FANMIRE_UPLOAD_KEY_PASSWORD` in the build environment. Release packaging fails rather than falling back to the debug key when signing is not configured.

From the project root, build and test with:

```powershell
npx tsc --noEmit
npm run lint
cd android
.\gradlew.bat assembleRelease
```

The shareable APK is written to `android/app/build/outputs/apk/release/app-release.apk`. Install it on an Android device with `adb install .\android\app\build\outputs\apk\release\app-release.apk`, or share the APK file. The application ID is `com.fanmiremobile`, version code is `1`, and version name is `1.0`.

Native CMake intermediates are staged under `android/app/build/cxx` by default. On Windows checkouts with long paths disabled, use an unused drive letter for a short temporary CMake path before building:

```powershell
if (Get-PSDrive F -ErrorAction SilentlyContinue) { throw "Choose another unused drive letter." }
$nativeBuildPath = Join-Path $env:TEMP ("fanmire-cxx-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $nativeBuildPath | Out-Null
subst F: $nativeBuildPath
$env:FANMIRE_CXX_STAGING_DIR = "F:\"
Push-Location android
try {
    .\gradlew.bat assembleRelease
    if ($LASTEXITCODE -ne 0) { throw "Release build failed." }
} finally {
    Pop-Location
    subst F: /d
    Remove-Item -LiteralPath $nativeBuildPath -Recurse -Force
}
```

The release signing configuration reads its credentials only from the ignored local properties file or environment variables.

## Brand assets

`src/assets/fanmire-official-google-play.png` is the Fanmire app icon published on the official Google Play listing: https://play.google.com/store/apps/details?id=com.fanmire. Android launcher, splash, and iOS app icon sizes are scaled from this square source without changing its proportions.

## Checks

```powershell
npx tsc --noEmit
npm run lint
npm test -- --runInBand
```
