# 🎵 Symphonix — Acapella & Quartet Vocal Arranger

**Symphonix** is a zero-dependency, 100% offline-capable digital audio workstation (DAW), **32nd-note Piano Roll tile composer**, and **Live Choral Sheet Music Studio** built for **SATB Choir**, **TLBB Barbershop Quartet**, and **Custom Vocal Ensembles** across **Windows, Linux, macOS, Android, and iOS**.

---

## 📦 App Files & Device Downloads (Release Assets)

Pushing a version tag (`v1.0.0`) triggers the multi-platform **Tauri v2** workflow (`.github/workflows/release.yml`), which compiles native installers and signature files for every desktop and mobile operating system and attaches them directly to **GitHub Releases → Assets**:

| Platform / OS | Release Asset File | Signature / Bundle | Download Link (GitHub Releases) |
| :--- | :--- | :--- | :--- |
| **🪟 Windows (Installer)** | `Symphonix_1.0.0_x64-setup.exe` | `Symphonix_1.0.0_x64-setup.exe.sig` | [`releases/latest/download/Symphonix_1.0.0_x64-setup.exe`](../../releases/latest/download/Symphonix_1.0.0_x64-setup.exe) |
| **🪟 Windows (MSI)** | `Symphonix_1.0.0_x64_en-US.msi` | `Symphonix_1.0.0_x64_en-US.msi.sig` | [`releases/latest/download/Symphonix_1.0.0_x64_en-US.msi`](../../releases/latest/download/Symphonix_1.0.0_x64_en-US.msi) |
| **🐧 Linux (AppImage)** | `Symphonix_1.0.0_amd64.AppImage` | `Symphonix_1.0.0_amd64.AppImage.sig` | [`releases/latest/download/Symphonix_1.0.0_amd64.AppImage`](../../releases/latest/download/Symphonix_1.0.0_amd64.AppImage) |
| **🐧 Linux (Debian/Ubuntu)** | `Symphonix_1.0.0_amd64.deb` | `Symphonix_1.0.0_amd64.deb.sig` | [`releases/latest/download/Symphonix_1.0.0_amd64.deb`](../../releases/latest/download/Symphonix_1.0.0_amd64.deb) |
| **🍏 macOS (Universal)** | `Symphonix_1.0.0_universal.dmg` | `Symphonix_universal.app.tar.gz` (+ `.sig`) | [`releases/latest/download/Symphonix_1.0.0_universal.dmg`](../../releases/latest/download/Symphonix_1.0.0_universal.dmg) |
| **🤖 Android (APK)** | `Symphonix_1.0.0_arm64.apk` | — | [`releases/latest/download/Symphonix_1.0.0_arm64.apk`](../../releases/latest/download/Symphonix_1.0.0_arm64.apk) |
| **🍎 iOS & iPadOS (IPA)** | `Symphonix_1.0.0_iOS.ipa` | — | [`releases/latest/download/Symphonix_1.0.0_iOS.ipa`](../../releases/latest/download/Symphonix_1.0.0_iOS.ipa) |
| **🌐 Standalone Offline Web** | `index.html` | GitHub Pages Web App | [`./index.html`](./index.html) |

> **Browse All Release Assets:** [`../../releases/latest`](../../releases/latest)

---

## ✨ Key Features

* **Startup Project Chooser**: Choose between **SATB Choir** (`SOP`, `ALT`, `TEN`, `BAS`, `BBX`), **TLBB Quartet** (`TEN`, `LEAD`, `BARI`, `BASS`, `PNO`), or an **Empty Project** (`Voice 1` + custom tracks) on a clean canvas.
* **32nd-Note Precision Piano Roll**:
  * Click and drag horizontally to draw **any exact tile length** in `1/32` steps (hold `Alt` for `1/64` sub-steps) or drag left/right tile edges to fine-tune duration.
  * 2D trackpad/mousepad scrolling, cursor-anchored `Ctrl/Cmd + Wheel` & `Alt + Wheel` zooming, two-finger pinch-zoom on mobile, **Ghost Notes**, and marquee multi-select.
* **Adjustable Slim Side Channels Panel**:
  * Drag the vertical splitter bar (or press `Tab`) to resize between compact rail, medium, and full mixer modes.
  * Inline-renameable voices (double-click or click `✎`), Mute/Solo, Volume sliders, and built-in Web Audio synthesizers (**Vocal Ooh, Aah, Mmm, Doo, Grand Piano, Acoustic Guitar, Electric Guitar, Vocal Beatbox**).
* **BandLab-Style Split at Playhead & Transport**:
  * **Slice / Split (`✂` / `Ctrl+B`)** splits note tiles straddling the playhead (or splits bars when empty), paired with **Rewind (`R`)**, **Play/Pause (`Space`)**, **Stop (`Enter`)**, and **Loop (`L`)**.
* **Live Interactive Choral Sheet Music**:
  * Real-time Grand Staff (Treble & Bass clefs) with **Song Key & Scale** signatures, augmentation dots, editable vocal syllables/lyrics on noteheads, synchronized playhead, and **Print / Save PDF**.
* **100% Offline Import & Export**:
  * **Import**: `.musicxml` / `.xml`, `.mid` / `.midi`, and `.abc` notation.
  * **Export**: Offline rendered `.wav` audio mix, `.musicxml`, `.abc`, `.json` project files, and standalone `.html` app.

---

## ⌨️ Keyboard Shortcuts

| Action | Shortcut | Action | Shortcut |
| :--- | :--- | :--- | :--- |
| Play / Pause | `Space` | Rewind 1 Bar / Start | `R` / `Enter` |
| Split / Slice at Playhead | `Ctrl/Cmd + B` | Undo / Redo | `Ctrl/Cmd + Z` / `Y` |
| Copy / Cut / Paste | `Ctrl/Cmd + C / X / V` | Duplicate / Select All | `Ctrl/Cmd + D / A` |
| Lengthen / Shorten (`1/32`) | `]` / `[` | Fine `1/64` Draw & Resize | `Hold Alt` |
| Pitch `±1` st / `±1` oct | `↑↓` / `Shift + ↑↓` | Nudge Timing (`1/32`) | `←` / `→` |
| Draw / Select / Erase / Pan | `B` / `V` / `E` / `H` | Ghost / Loop / Mute / Solo | `G` / `L` / `M` / `S` |
| Expand / Collapse Channels | `Tab` | Tiles / Split / Sheet View | `F7` / `F8` / `F9` |

---

## 🚀 GitHub Repository & Native Build Setup

1. **Initialize & push this repository to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "feat: initial release of Symphonix native & offline studio"
   git branch -M main
   git remote add origin https://github.com/<your-username>/symphonix.git
   git push -u origin main
   ```
2. **Build & Publish Native Installers to Release Assets**:
   * Push a version tag to trigger Windows (`.exe`, `.msi`), Linux (`.AppImage`, `.deb`), macOS (`.dmg`, `.app.tar.gz`), Android (`.apk`), and iOS (`.ipa`) builds automatically:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
3. **Enable GitHub Pages (Optional Web Version)**:
   * In **Settings → Pages → Source**, select **GitHub Actions** to also publish the browser edition.

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for more information.