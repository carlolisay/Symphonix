# Symphonix

Symphonix is a self-contained, offline vocal arranger, 88-key (`A0-C8`) 32nd-note piano roll composer, and live choral sheet music studio designed for SATB choir, TLBB quartet, and custom vocal arrangements across desktop and mobile browsers.

---

## Overview

Symphonix runs directly from `symphonix_studio_app.html` with no external runtime dependencies or build step required. Projects, voice configurations, region keys, and edits persist locally in browser storage, with full support for offline audio rendering and sheet music file exchange.

---

## Core Capabilities

- **Project Templates**: Start a clean session with **SATB** (`SOP`, `ALT`, `TEN`, `BAS`, `BBX`), **TLBB Quartet** (`TEN`, `LEAD`, `BARI`, `BASS`, `PNO`), or an **Empty Project** (`Voice 1` plus custom tracks), with optional session resume.
- **88-Key 32nd-Note Piano Roll**:
  - Click and drag horizontally to draw note tiles to any exact `1/32`-step length (hold `Alt` for `1/64` sub-steps), or drag left and right tile edges to adjust duration.
  - Supports 2D trackpad and mouse wheel scrolling with sticky pitch keys and bar ruler, cursor-anchored `Ctrl/Cmd + Wheel` and `Alt + Wheel` zooming, two-finger pinch zoom on touchscreens, ghost notes from other voices, and marquee multi-selection.
- **Region Slicing, Key Selection, and Draggable Playhead**:
  - **Slice (`Ctrl/Cmd + B`)** splits a region at any bar or mid-bar playhead position (and divides sustained notes crossing the split point), allowing each region to use an independent key and transpose region notes with **Transpose**.
  - Drag the playhead directly across the grid or ruler to scrub positions, alongside **Rewind (`R`)**, **Play/Pause (`Space`)**, **Stop (`Enter`)**, and **Loop (`L`)**.
- **Adjustable Channels Panel**:
  - Drag the vertical divider (or press `Tab`) to resize the sidebar across compact, medium, and full layouts.
  - Inline voice renaming (double-click or select the edit control), mute and solo toggles, volume controls, and synthesized vocal formants (`Ooh`, `Aah`, `Mmm`, `Doo`), grand piano, acoustic/electric guitar, and vocal beatbox.
- **Live Choral Sheet Music**:
  - Grand staff notation (treble and bass clefs) with key signatures, mid-piece/mid-bar key changes, ledger lines across the 88-key range, dotted note indicators, click-to-edit syllables/lyrics, synchronized playhead, and print/PDF output.
- **Import and Export**:
  - **Import**: `.musicxml`, `.xml`, `.mid`, `.midi`, and `.abc` notation files.
  - **Export**: Offline rendered `.wav` audio mixdown, `.musicxml`, `.abc`, `.json` project files, and a standalone `.html` copy of the studio.

---

## Keyboard Shortcuts

| Action | Shortcut | Action | Shortcut |
| :--- | :--- | :--- | :--- |
| Play / Pause | `Space` | Rewind 1 Bar / Start | `R` / `Enter` |
| Slice at Playhead | `Ctrl/Cmd + B` | Undo / Redo | `Ctrl/Cmd + Z` / `Y` |
| Copy / Cut / Paste | `Ctrl/Cmd + C / X / V` | Duplicate / Select All | `Ctrl/Cmd + D / A` |
| Lengthen / Shorten (`1/32`) | `]` / `[` | Fine `1/64` Draw & Resize | `Hold Alt` |
| Pitch `+/-1` Semitone / Octave | `Up/Down` / `Shift + Up/Down` | Nudge Timing (`1/32`) | `Left` / `Right` |
| Draw / Select / Erase / Pan | `B` / `V` / `E` / `H` | Ghost / Loop / Mute / Solo | `G` / `L` / `M` / `S` |
| Toggle Channels Panel | `Tab` | Tiles / Split / Sheet View | `F7` / `F8` / `F9` |