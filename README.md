# Symphonix Studio · Preview 3

[Web app](https://carlolisay.github.io/Symphonix/) · [Download Preview 3](https://github.com/carlolisay/Symphonix/releases/tag/1.0.0-preview.3) · [All releases](https://github.com/carlolisay/Symphonix/releases) · [Build from source](#build)

Symphonix Studio is an offline music editor for choirs, quartets and instrumental ensembles. Write each part on a piano roll, hear the voices together, then print a score or share a WAV recording for rehearsal. Your arrangements stay on your device.

## New in Preview 3 — PDF import and rehearsal controls

- Press **1–7** to set the next drawn tile to a whole, half, quarter, eighth, sixteenth, thirty-second or sixty-fourth note. The adjacent snap menu controls alignment separately.
- Press **L** to repeat the current bar. Drag **A** and **B** in the ruler or choose **Playback → Loop range** to enter seconds. Turning the loop off hides both markers. Projects retain the range.
- Choose **File → Import PDF**. Set the number of staves per system, clefs, key and meter. Check the blue circles, add or remove notes, adjust durations and gaps, then choose **Create new score**. Scan all pages for a multi-page score. The current page can also be pinned as a temporary reference.

PDF recognition is experimental. It works best with clear, straight, five-line staves. Check accidental signs, voice assignments and rhythms manually. The detector estimates quarter and half notes and does not interpret lyrics, beams, ties or repeats. Prefer embedded MusicXML when available. The bundled PDF.js reader runs locally.

## Features

- **Arrange voices and instruments.** Write four-part harmony for soprano, alto, tenor and bass, or set up a quartet with piano or guitar accompaniment.
- **Edit timing.** Drag note tiles and move the playhead in milliseconds. Notes snap within 10 ms by default. With no tile selected, use the arrow keys to pan.
- **Read the score.** View the vocal staves above the instruments, or show either group alone. Gaps between notes appear as rests.
- **Rehearse and share.** Use the metronome and count-in, record a vocal sample, print sheet music or export WAV audio.
- **Keep your work.** Save a `.symph` project, recover a local backup, reuse an arrangement template or open an older Symphonix JSON file.

## Install

[1.0.0 Preview 3](https://github.com/carlolisay/Symphonix/releases/tag/1.0.0-preview.3) uses manual updates. Save a **.symph** copy before switching devices or reinstalling. Open that file using **File → Open** on the new device.

### Web

[Launch Symphonix Studio](https://carlolisay.github.io/Symphonix/) and let it load once while online. Choose the browser’s install option if available. For a single file you can keep offline, [download the HTML edition](https://github.com/carlolisay/Symphonix/releases/download/1.0.0-preview.3/Symphonix-Studio.html) and open it in Edge or Chrome. To host the web app yourself, extract the [PWA ZIP](https://github.com/carlolisay/Symphonix/releases/download/1.0.0-preview.3/Symphonix-PWA.zip) and serve its contents over HTTPS.

### Desktop

On **Windows x64**, download the [EXE](https://github.com/carlolisay/Symphonix/releases/download/1.0.0-preview.3/Symphonix-Setup.exe) or [MSI](https://github.com/carlolisay/Symphonix/releases/download/1.0.0-preview.3/Symphonix.msi) and run one installer. Both preview installers are unsigned. On **macOS or Linux**, use the [web app](https://carlolisay.github.io/Symphonix/) or the offline HTML edition.

### Android

Open the [web app](https://carlolisay.github.io/Symphonix/) in Chrome and choose **Install app** or **Add to Home screen**. To test the native version, download and open the [debug APK](https://github.com/carlolisay/Symphonix/releases/download/1.0.0-preview.3/Symphonix-debug.apk). Back up your projects before replacing the test build.

### iOS

On an iPhone or iPad, open [Symphonix in Safari](https://carlolisay.github.io/Symphonix/) and tap **Share → Add to Home Screen → Add**. The [iOS simulator ZIP](https://github.com/carlolisay/Symphonix/releases/download/1.0.0-preview.3/Symphonix-iOS-Simulator.zip) is for developers using Xcode on a Mac. It cannot be installed on a physical device.

## Build

Use Node.js 24 and npm. The web build needs no additional packages.

~~~sh
git clone https://github.com/carlolisay/Symphonix.git
cd Symphonix
npm run build
~~~

Open `dist/Symphonix-Studio.html` locally. To host the installable web app, serve the entire `dist/` directory over HTTPS or localhost.

For native builds, run `npm install` in the repository root, then follow the row for your platform.

| Target | Tools | Build steps |
| --- | --- | --- |
| Windows x64 | Rust stable, MSVC C++ tools, Windows SDK and WebView2 | Run `npm run desktop`. Find the installers in `src-tauri/target/release/bundle/`. |
| Android | Android Studio, Android SDK and JDK 21 | Run `npm run android`, open the generated `android/` project in Android Studio and build a debug APK. |
| iOS | macOS, Xcode and CocoaPods | Run `npm run ios`, open `ios/App/App.xcworkspace` in Xcode and select a simulator. |

## Development

Edit the shared editor in `src/`. The build reads `src/order.json` to assemble the scripts. Keep platform changes in `native/`, `src-tauri/` or `scripts/mobile.mjs`. Capacitor regenerates the Android and iOS projects.

After `npm install`, run these checks from the repository root. On Windows with Edge installed, you can skip the Chromium installation.

~~~sh
npx playwright install --with-deps chromium
npm test
node scripts/check.mjs
~~~

See the [architecture overview](docs/ARCHITECTURE.md), [validation notes](docs/VALIDATION.md) and [build history](https://github.com/carlolisay/Symphonix/actions).

## License

This repository does not currently include a software license. [Contact the maintainer](https://github.com/carlolisay/Symphonix/issues) about permission to reuse or redistribute the code.

