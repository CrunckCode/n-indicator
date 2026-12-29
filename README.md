# N-Indicator

New York train times on your phone: subway, PATH, NJ Transit, LIRR, Metro-North, buses, NYC Ferry and Citi Bike. Pick two stations or type an address to get the next trains, the changes, the fare and the route on a map. It works without internet once it is saved on the phone.

Open it: https://crunckcode.github.io/n-indicator/

Developed by Deepak Chaudhary.

## Features

Full descriptions: https://crunckcode.github.io/n-indicator/features.html

| Group | What you get |
| --- | --- |
| Every day | Next trains and fares, one app for every operator, live times and delays, fastest and shortest routes, bus plus train trips, address search, rail map, works without internet |
| Finding your way | Arrow to the right station entrance, "will I make it", "I'm lost", follow your trip, new route when plans change, voice directions |
| Before you go | Usual trip check, planned work, trip alerts, fares and taxi comparison |
| Airport and travel | When to leave for JFK, Newark or LaGuardia, "I'm on my way" link for family, the nearest toilet that should be open, cheapest way to pay for a week |
| Visitors and night | Lessons for newcomers, trips read aloud, underground mode, night route, meet in the middle, how late each line usually is |
| For everyone | Step-free routes and elevator outages, larger text, screen reader support, English, Spanish, Hindi and Chinese, light and dark, rider reports |
| Your things | Home, work and saved trips, optional account (Google or email), share a trip, Android home screen widget, send feedback |

Some differences: the widget and alerts with the app closed are Android only, and NJ Transit and buses have printed times only.

## Put it on an iPhone

1. Open the address of this site in Safari.
2. Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that.
3. Tap View More or scroll down, tap Add to Home Screen, leave Open as Web App on, and tap Add.
4. Open it from the Home Screen once while you have internet.

## Where the times come from

Timetables and live times are published by the MTA, the Port Authority (PATH), NJ Transit, NYC Ferry and Citi Bike. Addresses come from the Overture Maps Foundation. Station entrances and streets: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Toilets: New York City open data, the MTA and OpenStreetMap. Shops: OpenStreetMap and Overture Maps. `docs/exits.json`, `docs/streets.json`, `docs/restrooms.json` and `docs/shops.json` contain OpenStreetMap data and are available under the [Open Database License](https://opendatacommons.org/licenses/odbl/). Subway entrances also use New York State open data. N-Indicator is not connected with any of them, or with m-Indicator.

## APIs

None of the transit feeds needs an API key.

### Outside APIs

| API | Used for | Format |
| --- | --- | --- |
| [MTA GTFS Realtime](https://www.mta.info/developers) | Live subway, LIRR and Metro-North times | Protocol Buffers |
| [MTA service alerts and elevator feed](https://www.mta.info/developers) | Delays, planned work, elevators out of service | JSON |
| Port Authority `ridepath.json` and PATH incidents | Live PATH times and notices | JSON |
| NYC Ferry GTFS Realtime | Live ferry times (Android app only) | Protocol Buffers |
| [Citi Bike GBFS](https://citibikenyc.com/system-data) | Bikes and docks at each station | JSON |
| [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) | Optional log in | OAuth 2.0 |
| [Google Apps Script](https://developers.google.com/apps-script/reference/mail/mail-app) | Sends the log in code by email | JSON |
| [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) | Opens walking directions in Google Maps | Link |

### Our own server API

Runs on Cloudflare Workers (`server/`).

| Endpoint | What it does |
| --- | --- |
| `GET /path`, `GET /news` | Passes on the PATH feeds, so the website can read them |
| `GET /reports`, `POST /report` | Rider reports |
| `POST /feedback` | Sends a message to the developer |
| `GET`, `PUT`, `DELETE /trip/<id>` | A shared trip, encrypted on the phone |
| `GET /in`, `GET /back`, `POST /session`, `POST /out` | Log in with Google, and log out |
| `POST /mail`, `POST /mail/check` | Log in with a code by email |
| `GET /data`, `PUT /data`, `DELETE /account` | Saved trips and settings, and account deletion |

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

Plain web code, with no framework and no bundler. A small optional server handles rider reports, PATH times, accounts, feedback and shared trips.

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
| Server storage | [Durable Objects](https://developers.cloudflare.com/durable-objects/) for rider reports and shared trips |
| Shared trips | AES-GCM encryption on the phone with the [Web Crypto API](https://developer.mozilla.org/docs/Web/API/Web_Crypto_API) |
| Phone features | [Geolocation](https://developer.mozilla.org/docs/Web/API/Geolocation_API), [device orientation](https://developer.mozilla.org/docs/Web/API/Device_orientation_events) (compass), [speech synthesis](https://developer.mozilla.org/docs/Web/API/SpeechSynthesis), [screen wake lock](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) |
| Scheduled job | [GitHub Actions](https://docs.github.com/actions) counts train delays every 15 minutes |
| Server and accessibility tests | [Miniflare](https://miniflare.dev/), [axe-core](https://github.com/dequelabs/axe-core) |
| Hosting | [GitHub Pages](https://pages.github.com/); [Cloudflare Workers](https://workers.cloudflare.com/) for the optional server |
| Accounts | [Sign in with Google](https://developers.google.com/identity/openid-connect/openid-connect) and a [Cloudflare D1](https://developers.cloudflare.com/d1/) database |
| Font | [Inter Tight](https://fonts.google.com/specimen/Inter+Tight) |
| Data format | [GTFS](https://gtfs.org/) timetables, shrunk to JSON |

Written with Claude, an AI assistant made by Anthropic, to Deepak Chaudhary's design and testing.

New here? Read `GUIDE.md`: how to use the app and how it was built. `CLAUDE.md` has the detailed instructions for working on it with Claude.

The key that signs the Android app is private and is not here.
