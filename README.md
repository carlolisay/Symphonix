# Symphonix Studio

An offline-first arranger for SATB, quartet, and instrumental music. The full score places vocals above the accompanying instruments. All parts share the same time axis. Audio playback and editing work locally.

## First run

Open **preview/Symphonix-Studio.html** in a current version of Edge or Chrome. No server, Java installation, account or npm download is required for this preview. Use **File → Open** to import an existing Symphonix JSON project. Use **Save .symph** or Ctrl+S to keep a portable copy. Browser storage belongs to the browser profile and file path. Before moving from an older edition, save a JSON copy from that edition.

The version in this package is 1.0.0. The Windows portable edition is supplied separately. A desktop or mobile release must be built for each platform.

## Put the repository on GitHub

Create an empty repository in your GitHub account. Extract the source ZIP and open a terminal **in the folder containing package.json**. Substitute your own GitHub URL. Include the hidden .github directory.

```sh
git init -b main
git add .
git status
git commit -m "Import Symphonix Studio 1.0.0"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

If you already have a repository with files, clone it first, copy these files into a new branch, review differences, then commit and push that branch. Do not force-push. The browser upload interface may omit dot folders. Check that **.github/workflows/build.yml** appears on GitHub.

A main branch push runs checks and requests platform builds. In Actions, open the run to find the artifacts. Review the native build logs before creating a release. Enable Actions if it is disabled. GitHub-hosted Windows and macOS builds use runner minutes.

**Read [the release guide](docs/RELEASE.md) before the first public build.** Choose a permanent application ID and configure signing first. Release builds read the repository name from GitHub Actions. For local browser copies use File → Preferences to set a public owner/repo. For custom local builds edit studio.json. Never include a GitHub access token in client code.

## Develop

Use Node 24 LTS with npm. The development source is in src/, native/, src-tauri/, scripts/ and windows/. The preview is a generated snapshot, so edit the source files.

| Command | What it does |
| --- | --- |
| node scripts/build.mjs | Build dist/ with both a self-contained HTML file and PWA assets. No npm packages required. |
| node scripts/test.mjs | Run the browser suite on Windows with Edge. On other systems install npm packages and Chromium first. |
| node scripts/check.mjs | Check project configuration, native TypeScript syntax and icons after building. |
| npm install | Resolve native dependencies and test tooling. Keep the generated package-lock.json after review. |
| npx playwright install --with-deps chromium | Install Chromium for the non-Windows browser test path. |
| npm run desktop | Build Windows EXE and MSI with Tauri, Rust stable, MSVC C++ tools, WebView2 and the Windows SDK. |
| npm run android | Build the shared editor, generate or sync the Android Studio project and add native integrations. |
| npm run ios | On macOS with Xcode and CocoaPods, generate or sync the iOS workspace. |
| ./windows/build.ps1 | From Windows PowerShell with a full JDK 26 and Node 24, create a portable app image with a bundled runtime. |

Android and iOS project shells come from the installed Capacitor CLI. They are generated folders, excluded from Git. Keep customizations in native/ and scripts/mobile.mjs. Use a fresh checkout when changing the application ID. For Android set JAVA_HOME to JDK 21 for the Gradle build even if the portable PC build uses JDK 26.

## Using Studio

- **File** opens, saves and backs up projects. Projects contains the local recovery history.
- **Library** creates arrangement templates, backup files and portable libraries of loaded vocal samples.
- **Arrange** adds singers, guitars or piano. Full score, Vocals and Instruments are available from the sheet toolbar.
- **Playback** offers a metronome, count-in, recorded voice input and WAV rendering. The default instruments use local synthesis. No commercial sound library is bundled.
- **Preferences** controls 10 ms alignment, grid, playback follow, backup interval, retention, audio hints, navigation language and update checks. Exact sound latency and buffer size are determined by the audio device and WebView. Filipino localization covers navigation, not all dialogs.
- **Help → Check for updates** works with a public release feed once a repository is set. You can disable automatic checks.

See [architecture](docs/ARCHITECTURE.md), [releases](docs/RELEASE.md) and [validation](docs/VALIDATION.md).
