# Architecture

## Runtime boundaries

The editor shares one HTML, CSS, JavaScript and TypeScript source tree. scripts/build.mjs strips types from the new platform and package code and assembles the editor in the explicit order defined in src/order.json. The existing feature files share one private closure and mutable project state. This preserves offline file launching and legacy editor behavior. They are not isolated ES modules. New native adapters use ES imports bundled by esbuild. There is no remote application server.

| Layer | Location and responsibility |
| --- | --- |
| Music | src/core and src/music contain project state, meter, pitch, chord and voice analysis. |
| Editing | src/editor handles canvas input, note placement, channels, undoable edits and navigation. |
| Sound | src/audio schedules notes against the Web Audio clock, mixes recordings and synthesizers, and manages playback. |
| Notation | src/notation renders the stacked SVG score, inferred rests, ties and the shared playhead. Rests are derived, so moving a note changes its surrounding rests. |
| Persistence | src/projects and src/platform/vault.ts coordinate validation, history and storage. |
| Exchange | src/formats handles JSON, MIDI, MusicXML, ABC, WAV and Symphonix ZIP packages. |
| UI | src/index.html and src/ui contain the shell, ribbon, dialogs and responsive layout. |
| Native | native/desktop.ts and native/mobile.ts implement storage, export, printing, links and platform services. src-tauri/ contains Rust configuration and permissions. |

## Data and recovery

Browser, portable and web installations use IndexedDB. Tauri and Capacitor use SQLite with a versioned key-value table defined in native/database.ts. Values are complete serialized projects or settings. Writes are queued, with a short 80 ms coalescing window. A fallback uses browser local storage if the main database is unavailable. Closing a process before a queued write completes may lose the last edit. Export before switching devices or uninstalling. Clearing site data erases the web library. No project data is uploaded by the update check.

Each project has its own ID. Automatic recovery captures a previous version on edits after the selected backup interval. The manual backup command creates a checkpoint immediately. Recovery opens a new copy. The default history retains three checkpoints and can be adjusted to five.

## File formats

The four portable formats are ZIP containers, using raw DEFLATE when supported. They use manifest.json version 1 and either project.json or samples.json. The reader checks CRCs, allowed entries and a 64 MB limit. CRC detects accidental corruption and does not establish authorship. Keep sound libraries small.

| Extension | Contents |
| --- | --- |
| .symph | Full editable score and embedded user recordings. |
| .symphbak | Restorable score snapshot. |
| .symphtpl | Parts, meter, key and mixer configuration with notes removed. |
| .symphlib | Loaded vocal recordings and root pitches. Open inside an existing project to add tracks. |

Use the in-app Open command. OS double-click associations are not registered. Browser download locations depend on browser settings. Tauri uses a native Save dialog. Mobile exports use the OS share sheet. Import and export support a practical subset of each music format. Use .symph to preserve the exact editor data. Current arrangements have a 64-bar limit.

## Offline and network behavior

All notes, scores, icons, fonts (system fonts), synths and imported samples are local. GitHub metadata is fetched on optional checks. The settings only request a network type restriction when initiating a managed download. On hosts that cannot verify Wi-Fi, the managed download is blocked until the preference is changed. Links to external stores and web pages are governed by their own network settings. A PWA caches its shell after the first secure online visit. A new service worker becomes active after old app windows close. The PC portable edition launches the offline HTML in Edge or Chrome app mode. It is distinct from the native SQLite desktop edition.
