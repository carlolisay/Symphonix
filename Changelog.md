# Changelog

All notable changes to **Symphonix** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Planned
- Custom chord symbol annotations above the Grand Staff
- Multi-measure rest grouping in Sheet Music print layout
- Rehearsal metronome click track and MIDI hardware controller input

---

## [1.0.0] - 2026-12-12

### Added
- **Native Cross-Platform App Packaging (Tauri v2)**:
  - Automated GitHub Releases matrix producing signed desktop installers (`-setup.exe`, `_en-US.msi`, `.AppImage`, `.deb`, `.dmg`, `.app.tar.gz` + `.sig` files) and mobile packages (`Android .apk` and `iOS .ipa`).
- **Startup Loading & Project Chooser**: Branded **Symphonix** boot screen with one-click templates for **SATB Choir**, **TLBB Quartet**, and **Empty Project**, plus session resume support.
- **32nd-Note Precision Piano Roll**:
  - Free-length click-and-drag note tile drawing and left/right edge resizing in `1/32` steps (`Alt` for `1/64` sub-steps).
  - Native 2D trackpad/mousepad scrolling with sticky pitch keys and bar ruler, cursor-anchored `Ctrl/Alt + Wheel` zoom, and mobile two-finger pinch-zoom.
- **BandLab-Style Split & Transport Controls**:
  - **Split / Slice (`Ctrl+B`)** to slice note tiles straddling the playhead or split bars into new measures, paired with **Rewind (`R`)**, **Play/Pause (`Space`)**, **Stop (`Enter`)**, and **Loop (`L`)**.
- **Adjustable Slim Side Channels Panel**:
  - Drag-resizable sidebar (`64px`–`340px`) with inline renameable voices, Mute/Solo toggles, volume sliders, and offline Web Audio synthesizers (**Vocal Ooh, Aah, Mmm, Doo, Grand Piano, Acoustic Guitar, Electric Guitar, Vocal Beatbox**).
- **Live Interactive Choral Sheet Music & Offline I/O**:
  - Grand Staff (Treble & Bass clefs) with **Key & Scale** signatures, dotted note rendering, click-to-edit vocal syllables/lyrics, and `.wav`, `.musicxml`, `.mid`, `.abc`, and `.json` import/export.