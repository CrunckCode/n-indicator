# N-Indicator

New York train times on your phone: subway, PATH, NJ Transit, LIRR, Metro-North, buses, NYC Ferry and Citi Bike. Pick two stations or type an address to get the next trains, the changes, the fare and the route on a map. It works without internet once it is saved on the phone.

Developed by Deepak Chaudhary.

## Put it on an iPhone

1. Open the address of this site in Safari.
2. Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that.
3. Tap View More or scroll down, tap Add to Home Screen, leave Open as Web App on, and tap Add.
4. Open it from the Home Screen once while you have internet.

## Where the times come from

Timetables and live times are published by the MTA, the Port Authority (PATH), NJ Transit, NYC Ferry and Citi Bike. Addresses come from the Overture Maps Foundation. N-Indicator is not connected with any of them, or with m-Indicator.

## What is in this repository

| Folder | What it holds |
| --- | --- |
| `docs/` | The website, which is also the iPhone app. GitHub Pages serves this folder. |
| `android/` | The Android app around the same pages: source, build script and tests. |
| `install/` | The Android install file. |
| `tools/` | Scripts that make the timetable, map and logo files, and the tests. |
| `design/`, `logo/` | Pictures of the app, the rail map and the logo. |

## Tech stack

Plain web code, with no framework, no bundler and no server of our own.

| Part | Technology |
| --- | --- |
| App screens | [HTML](https://developer.mozilla.org/docs/Web/HTML), [CSS](https://developer.mozilla.org/docs/Web/CSS), [JavaScript](https://developer.mozilla.org/docs/Web/JavaScript) |
| Works offline and installs on iPhone | [Service worker](https://developer.mozilla.org/docs/Web/API/Service_Worker_API), [web app manifest](https://developer.mozilla.org/docs/Web/Manifest), [local storage](https://developer.mozilla.org/docs/Web/API/Window/localStorage) |
| Maps | [SVG](https://developer.mozilla.org/docs/Web/SVG), drawn by our own Python scripts |
| Trip planning | Our own round-based search in JavaScript (`docs/router.js`) |
| Live times | MTA [GTFS Realtime](https://gtfs.org/documentation/realtime/reference/) feeds, read by our own small [Protocol Buffers](https://protobuf.dev/) reader |
| Android app | [Java](https://dev.java/) with an [Android WebView](https://developer.android.com/reference/android/webkit/WebView), alarms and a home screen widget |
| Android build | Shell script with [Android build tools](https://developer.android.com/tools) (aapt, dalvik-exchange, zipalign, apksigner) |
| Data scripts | [Python](https://www.python.org/) with [PyArrow](https://arrow.apache.org/docs/python/) (addresses) and [Pillow](https://python-pillow.org/) (logo); [Node.js](https://nodejs.org/) |
| Tests | [Playwright](https://playwright.dev/) for the screens; [JUnit](https://junit.org/junit4/) and [Robolectric](https://robolectric.org/) for Android |
| Hosting | [GitHub Pages](https://pages.github.com/) |
| Font | [Inter Tight](https://fonts.google.com/specimen/Inter+Tight) |
| Data format | [GTFS](https://gtfs.org/) timetables, shrunk to JSON |

Written with Claude, an AI assistant made by Anthropic, to Deepak Chaudhary's design and testing.

New here? Read `GUIDE.md`: how to use the app and how it was built. `CLAUDE.md` has the detailed instructions for working on it with Claude.

The key that signs the Android app is private and is not here.
