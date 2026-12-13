# Building and shipping releases

## Set up once

1. Choose a permanent lowercase application identifier, e.g. com.yourstudio.symphonix. The supplied com.symphonix.studio is a placeholder. Use the Actions variable APP_ID and mirror it in studio.json for local builds. Register the same ID with Apple and Google if publishing. Do not change IDs or signing identities between updates.
2. Use a public GitHub repository or a separate public distribution feed with suitable release automation. The built-in release check makes unauthenticated requests. Private repositories need an alternative public distribution endpoint. No client token is required or provided.
3. Review .github/workflows/build.yml and set repository variables and secrets in Settings → Secrets and variables → Actions. Never commit private keys, certificates or passwords. Use protected branches, restrict tag creation, and review dependencies. The first networked npm install and Cargo build will generate lockfiles. Review and commit these before production, switch CI to npm ci and pin external Actions to audited commits.
4. Run the workflow manually or push main. With no credentials the pipeline requests browser tests, Windows installers with no configured auto-installer, Android debug APK and an unsigned iOS simulator build. These are test outputs, not store releases. A simulator ZIP cannot install on an iPhone.

## Windows

The optional portable Windows edition uses Java to open the local editor in Edge or Chrome. It checks the feed and opens release notes for manual updates. Keep its folder in one location to retain browser data. Export your projects before migrating to Tauri.

For native in-app updates use the Tauri edition from the first release. After npm install, generate an updater key pair in a secure folder outside the repository using the Tauri CLI. For example, in PowerShell:

```powershell
npx tauri signer generate -w "$HOME/symphonix-updater.key"
```

Set UPDATER_PUBLIC_KEY as a repository variable containing the generated public key text. Set TAURI_SIGNING_PRIVATE_KEY as the private key text in a GitHub secret and TAURI_SIGNING_PRIVATE_KEY_PASSWORD as its password. Keep a protected backup of the signing material. Tauri updater signatures and Windows Authenticode are separate. This project does not provide an Authenticode certificate. Unsigned Windows installers may display an unknown publisher warning.

Tag builds with signing enabled produce an NSIS .exe, WiX .msi and latest.json containing update signatures. The client checks the stable release endpoint, confirms the version and uses Tauri to verify and install. A missing key, invalid signature or mismatched version prevents managed installation. Beta builds can be discovered through the Beta preference and opened in the release page. The managed installer uses stable versions. Avoid publishing a newer stable release without latest.json to clients already relying on this channel.

## Android

Use Android Studio, Android SDK and JDK 21. Run npm run android, then npx cap open android. For a local test APK run gradlew.bat assembleDebug from android/ on Windows. On Linux use ./gradlew assembleDebug.

For production use an Android release keystore. Configure these GitHub secrets for tag builds:

- ANDROID_KEYSTORE_B64 holds Base64 of the binary keystore.
- ANDROID_KEYSTORE_PASSWORD is the store password.
- ANDROID_KEY_ALIAS and ANDROID_KEY_PASSWORD identify the release key.

Use a secure local tool to encode credentials. Base64 is not encryption. Preserve the signing key and increment the version code. CI uses github.run_number, so keep the workflow identity stable. For an existing app, choose a build number above all previous published builds.

Signed builds produce a direct-distribution APK for Releases and an AAB in the play-bundle workflow artifact. Leave PLAY_STORE_URL blank for direct APK distribution. The app opens the release APK and the user confirms installation in Android. Set PLAY_STORE_URL to the official Play listing for a store distribution. The store handles updates. Do not assume APK and Play signing keys are interchangeable. Use separate release channels if keys differ. Never distribute an automatic APK installer in the Play version.

## iOS

Use a Mac with Xcode and CocoaPods or the macOS Actions runner. Run npm run ios and npx cap open ios. The native build requires the correct bundle ID and Apple signing. The standard workflow builds a simulator version first. To enable an App Store archive on tags, set APPLE_TEAM_ID as a variable. Supply IOS_P12_B64, IOS_P12_PASSWORD and IOS_PROFILE_B64 as secrets. Use a matching Apple Distribution certificate with private key, and an App Store distribution provisioning profile. Set APPLE_STORE_URL to the published Apple listing. The signed IPA is a private workflow artifact, not a direct GitHub install. Keep Apple distribution builds on Apple channels. GitHub notifies the app of versions. The user completes the update through the store. Review the native template, entitlements, privacy declarations, export compliance and signing on a real device before distribution.

## Release steps

Set package.json version to a new unique semantic version. Update CHANGELOG.md and commit. The first release can use the supplied 1.0.0 version.

```sh
git push origin main
git tag v1.0.0
git push origin v1.0.0
```

The build rejects tag and package version mismatches. For an opt-in prerelease use 1.1.0-beta.1 with tag v1.1.0-beta.1. The release job publishes web and Windows builds and a signed APK when present. iOS processing runs separately. It also generates checksums.txt and, when applicable, latest.json and android-update.json. The Android client uses the release assets list. Do not upload APKs or IPA files to the source tree.

The separate **Send signed artifacts to internal testing** workflow is manual. Use a protected internal-testing environment with required reviewers. Supply a successful tag build's numeric run ID. For a Play internal draft, configure PLAY_SERVICE_ACCOUNT_JSON and APP_ID after the initial Play Console setup. For App Store Connect upload, configure APPSTORE_KEY_ID, APPSTORE_ISSUER_ID and APPSTORE_KEY_P8_B64. Finish review, testing and distribution in the relevant console. This workflow does not publish a production store release.

## Installable web version

In GitHub Settings → Pages choose GitHub Actions. Run Publish offline web app manually. Open the HTTPS address, let the app finish loading, then install using the browser menu or iOS Add to Home Screen. Confirm offline launch before depending on it. For future deployments rerun this workflow. The standalone downloadable HTML works directly without a web server.

## Reference links

- [Tauri updater](https://v2.tauri.app/plugin/updater/)
- [Tauri Windows packaging](https://v2.tauri.app/distribute/windows-installer/)
- [Capacitor development workflow](https://capacitorjs.com/docs/basics/workflow)
- [Android signing](https://developer.android.com/studio/publish/app-signing)
- [Apple build uploads](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/)
- [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases)
