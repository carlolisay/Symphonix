# Verification and limits

## Verified locally on Windows x64

- Node 24 produced the self-contained HTML and PWA files using built-in tools.
- The browser harness ran in a fresh headless Edge profile against a temporary local origin. All 110 checks passed. Coverage includes the previous 97 editor checks plus persistent data, project package round trip, archive corruption handling, templates, sample libraries, backups, preferences, version ordering and simulated update checks.
- The JDK 26 portable application image was generated and the launcher completed its --check startup path. This checks that its packaged HTML exists. The music editor was tested separately in Edge. Both ZIPs were checked for integrity.
- Native adapter syntax, JSON configurations and icon generation were checked. These checks do not resolve or compile third-party native modules.

## Still to verify with real platform tooling

1. Install dependencies on a networked build machine. This package was assembled without npm, Cargo, Android SDK, Xcode or store credentials. It has no resolved npm or Cargo lockfile. Do not treat native configuration files as tested installers.
2. Run the main workflow. Review each platform job. Validate Tauri capabilities, native save dialogs, SQLite persistence, microphone-free import of a local sample and OS share/print dialogs. Check playback timing on real devices.
3. Test a signed upgrade from a lower version and an invalid signature. Verify that a saved project survives. Check offline launch, low storage and the Store links. A simulated release response was tested locally. No live GitHub release or device update was performed.
4. Verify PWA installation and caching on your own HTTPS domain. Mobile WebViews vary in audio routing, printing and background behavior. On iOS a standard App Store update uses the store. Android direct APK updates require system approval. Play builds link to the store rather than invoking the Play Core update sheet.
5. Confirm account eligibility and distribution requirements before publishing. The supplied source contains no private signing material and no published app ID.

The core score and playback features retain the original JavaScript implementation. TypeScript is used in storage, project packaging, preferences, update checks and platform adapters. No cloud synchronization or server account is required.
