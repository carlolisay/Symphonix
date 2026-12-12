# 🏗️ Symphonix — Repository & Multi-Platform Architecture

**Symphonix** uses a **single-file offline web engine** (`index.html`) wrapped by **Tauri v2** (`src-tauri/`) and automated via **GitHub Actions** (`.github/workflows/`) to produce native desktop and mobile packages from one unified codebase.

---

## 1. Directory & File Architecture

```text
symphonix/
├── index.html                        # Core offline DAW, 32nd-note Piano Roll, Web Audio Synth & Live Sheet Music
├── package.json                      # Build scripts & Tauri v2 CLI configuration
├── README.md                         # Project documentation & GitHub Releases download links
├── ARCHITECTURE.md                   # System & repository architecture documentation
├── CHANGELOG.md                      # Version history & future release notes
├── LICENSE                           # MIT open-source license
├── .gitignore                        # Excludes build artifacts (node_modules/, dist/, target/, gen/)
│
├── .github/
│   └── workflows/
│       ├── deploy.yml                # Deploys index.html to GitHub Pages on push to main
│       └── release.yml               # Builds & attaches .exe, .msi, .AppImage, .deb, .dmg, .apk, .ipa + .sig
│
├── scripts/
│   └── generate-icon.mjs             # Zero-dependency 1024x1024 PNG icon generator for Tauri bundling
│
└── src-tauri/
    ├── Cargo.toml                    # Rust crate manifest & Tauri v2 dependencies
    ├── build.rs                      # Tauri Rust compile-time build script
    ├── tauri.conf.json               # Window dimensions, bundle targets, and updater .sig artifact config
    ├── capabilities/
    │   └── default.json              # Tauri v2 security permissions for the main window
    └── src/
        ├── main.rs                   # Desktop binary entrypoint (Windows/Linux/macOS)
        └── lib.rs                    # Shared mobile + desktop Tauri application runtime
```

---

## 2. Subsystem Responsibilities

### A. Frontend Studio Engine (`index.html`)
* **Zero-Dependency Runtime**: All layout styles, vector icons, audio DSP, music notation engraving, and file parsers live inside `index.html` so the app operates 100% offline.
* **Audio Engine (`OfflineVocalSynth`)**: Real-time Web Audio API formant synthesis (`Ooh`, `Aah`, `Mmm`, `Doo`), acoustic/electric guitar, grand piano, vocal beatbox percussion, and `OfflineAudioContext` `.wav` mixdown rendering.
* **32nd-Note Piano Roll**: High-precision grid (`32` ticks per `4/4` bar, `1/64` fine sub-steps with `Alt`), ghost notes, marquee multi-select, and BandLab-style playhead slicing (`Ctrl+B`).
* **Live Choral Sheet Music**: Dynamic SVG Grand Staff engraving (Treble & Bass clefs) with key signatures, augmentation dots, editable syllables, and `.musicxml` / `.mid` / `.abc` import/export.

### B. Native Wrapper (`src-tauri/`)
* **`tauri.conf.json`**: Points `frontendDist` to `../dist` (populated by `npm run build:web`), enables `createUpdaterArtifacts: true` to emit `.sig` signature files alongside desktop installers, and targets all platforms.
* **`src/lib.rs` & `src/main.rs`**: Boots the native WebView window on Windows (WebView2), Linux (WebKitGTK), macOS/iOS (WKWebView), and Android (Android System WebView).

### C. CI/CD Release Pipeline (`.github/workflows/release.yml`)
1. **Desktop Matrix (`build-desktop`)**: Runs on `ubuntu-22.04`, `windows-latest`, and `macos-latest` to compile `.AppImage`, `.deb`, `-setup.exe`, `_en-US.msi`, `.dmg`, and `.app.tar.gz` plus their `.sig` updater signatures.
2. **Android Build (`build-android`)**: Initializes the Tauri Android Gradle project with NDK 26 and outputs `Symphonix_1.0.0_arm64.apk`.
3. **iOS Build (`build-ios`)**: Initializes the Tauri Xcode project on macOS and packages `Symphonix_1.0.0_iOS.ipa`.