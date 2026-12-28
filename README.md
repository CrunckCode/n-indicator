# N-Indicator

New York train times on your phone: subway, PATH, NJ Transit, LIRR, Metro-North, buses, NYC Ferry and Citi Bike. Pick two stations or type an address to get the next trains, the changes, the fare and the route on a map. It works without internet once it is saved on the phone.

It can check your usual trip and warn you before you leave, show planned weekend work, and join a bus and a train in one trip. Every feature is described here: https://crunckcode.github.io/n-indicator/features.html

Near a station, it points to the right entrance for your train with an arrow, says if you will make it, and finds a new way when plans change. It can speak the directions in English, Spanish, Hindi and Chinese.

For visitors it explains how to pay, uptown and downtown, and local and express trains, and it reads each trip aloud. It works underground with no signal, finds a calmer way at night, finds a fair place for two people to meet, and shows how late each line usually is.

It also says when to leave for a flight from JFK, Newark or LaGuardia, finds station toilets, works out the cheapest way to pay for a week, and makes a link so family can follow one trip. The trip is locked on the phone, so the server cannot read it, and no position is sent.

Open it: https://crunckcode.github.io/n-indicator/

Developed by Deepak Chaudhary.

## Put it on an iPhone

1. Open the address of this site in Safari.
2. Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that.
3. Tap View More or scroll down, tap Add to Home Screen, leave Open as Web App on, and tap Add.
4. Open it from the Home Screen once while you have internet.

## Where the times come from

Timetables and live times are published by the MTA, the Port Authority (PATH), NJ Transit, NYC Ferry and Citi Bike. Addresses come from the Overture Maps Foundation. Station entrances and streets: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). `docs/exits.json` and `docs/streets.json` contain OpenStreetMap data and are available under the [Open Database License](https://opendatacommons.org/licenses/odbl/). Subway entrances also use New York State open data. N-Indicator is not connected with any of them, or with m-Indicator.

## What is in this repository

| Folder | What it holds |
| --- | --- |
| `docs/` | The website, which is also the iPhone app. GitHub Pages serves this folder. |
| `android/` | The Android app around the same pages: source, build script and tests. |
| `server/` | A small optional server for rider reports, PATH times, accounts, feedback and shared trips, for Cloudflare Workers. |
| `install/` | The Android install file. |
| `tools/` | Scripts that make the timetable, map and logo files, and the tests. |
| `design/`, `logo/` | Pictures of the app, the rail map and the logo. |

## Tech stack

Plain web code, with no framework and no bundler. A small optional server handles rider reports and accounts.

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
| Hosting | [GitHub Pages](https://pages.github.com/); [Cloudflare Workers](https://workers.cloudflare.com/) for the optional server |
| Accounts | [Sign in with Google](https://developers.google.com/identity/openid-connect/openid-connect) and a [Cloudflare D1](https://developers.cloudflare.com/d1/) database |
| Font | [Inter Tight](https://fonts.google.com/specimen/Inter+Tight) |
| Data format | [GTFS](https://gtfs.org/) timetables, shrunk to JSON |

Written with Claude, an AI assistant made by Anthropic, to Deepak Chaudhary's design and testing.

New here? Read `GUIDE.md`: how to use the app and how it was built. `CLAUDE.md` has the detailed instructions for working on it with Claude.

The key that signs the Android app is private and is not here.
