# N-Indicator guide

This guide has two parts: how to use the app, and how it was built.

![The app in light mode](design/version-16.png)

---

# Part 1: Using the app

## Install it

**Android**

1. Copy `install/N-Indicator-version-22.1.apk` to the phone, or download it there.
2. Tap the file. If the phone asks, allow installing from that app.
3. On a Samsung phone, Auto Blocker may stop it. Turn it off in Settings, Security and privacy, Auto Blocker, install the app, then turn it on again.
4. Open N-Indicator.

**iPhone**

1. Open https://crunckcode.github.io/n-indicator/ in Safari.
2. Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that.
3. Tap View More or scroll down, then tap Add to Home Screen.
4. Leave Open as Web App on and tap Add.
5. Open it from the Home Screen once while you have internet. After that it opens without internet too.

![The app on an iPhone](design/iphone-preview.png)

## Find a train

1. On **Trip**, tap **From** and choose a station, a famous place or a street address. **My location** works too.
2. Tap **To** and do the same. The round button with arrows swaps them.
3. The next train is at the top, with the minutes until it leaves. Other routes and later trains are below.

- **Steps** says what to do, one line at a time: which station, which train, where to change, where to get off.
- **Map** shows the route in color on the map.
- **Alerts** reminds you when to leave, when to get off, and when the last good train goes.
- **Share** sends the trip as text.
- **Fastest** and **Shortest** mark the quickest route and the one with the fewest miles.
- The **star** saves a trip.
- The **wheelchair** button shows only step-free routes.
- **Pick a time** plans for another day or hour.

**Example.** From Harrison to an address on Wall Street, the app says to start at Harrison, which station to get off at, and how to walk the rest.

## Find the exact entrance

![Guide, trip and lost screens](design/version-10-light.png)

- **Guide me to the train** (under the next train) shows an arrow that turns with your phone, the distance, the entrance to use, and a small street map. At stations where a staircase serves only one direction, it picks the correct one if that is known. **Street photo** opens Google's picture of the spot.
- The colored box says if you will make the train: **walk**, **hurry**, or **take the next one**.
- **I'm lost** (top of the screen) says where you are, points to the nearest station and shows the way home. Set your home once.
- **I am on the train** or **Start this trip** follows your trip. If you miss the train, pass your stop or a line has a problem, it offers a new way. You can also tell it yourself with the buttons under **Plans changed?**
- **Turn on voice** reads the directions aloud in English, Spanish, Hindi or Chinese. The phone needs a voice for that language.

- **Report a problem** (on a station page and under the arrow) tells other riders that it is crowded, an entrance is closed or an elevator is not working. Others see it when two people say the same. It shows only once the small server is turned on; `CLAUDE.md` part 14 explains how.

Keep the app open for the arrow, the voice and the trip. The arrow is least accurate between tall buildings and does not work underground, so trust the street names and signs first.

## Find anything

Tap the magnifying glass at the top and type what you need in your own words, such as toilet, airport, wheelchair or dark mode. It finds features, stations, famous places and addresses, in English, Spanish, Hindi (also in English letters) and Chinese, and it forgives spelling mistakes.

## Plan ahead

In the **Menu**. The six most needed things are large tiles; the others are in groups that open with a tap:

- **My usual trip.** Save the trip, the days and the time. Before you leave, the app checks your lines and warns you when there is a problem. On Android this works with the app closed. On iPhone it shows at the top of the first screen while the app is open.
- **Planned changes.** The work the MTA has announced for the weekend or any date, first for your trip and then for all lines. "Find a way without" gives another route.
- **Go to the airport.** Choose JFK, Newark or LaGuardia, and the date and time of the flight. The app says when to leave, each step, and the full fare with the AirTrain. It starts from the From station on the first screen.
- **Night route.** The trip with fewer changes, less walking outside and shorter waits, and the last good train. From 9:30 pm it is also on the Trip screen.
- **Meet in the middle.** Say where you both start. The app lists stations that both reach at about the same time.
- **Famous places.** Trains to the sights, from your starting station.

In **Menu**, On the way:

- **I'm on my way.** Start a trip, then tap **Share a link to this trip** and send the link to family. They see your trains and when you arrive, not where you are. Nothing is shared before you tap it, and it ends by itself. It appears once Deepak has turned it on.
- **Underground mode.** The stops of your train and where to get off, with no signal. If the train is late, tap the stop you are at, and the times move. The phone buzzes before your stop while the app is open.
- **Toilets.** The nearest toilet that should be open now, in parks, libraries, stations and public buildings, with an arrow that leads you there. Say "It is closed" or "I cannot find it", and the app shows the next one.

In **Menu**, Money: **Fares**, **What a week costs** and **Yellow taxi estimate**.

- **What a week costs.** Count your PATH and subway rides, and the app shows the cheapest way to pay.

In **Menu**, Help and about:

- **Send feedback.** Tell Deepak about a problem or an idea. It appears once Deepak has turned it on.

In **Menu**, On the way:

- **Wrong train.** Tap the train you are on. The app says where to get off, whether you can cross without paying again, and which train takes you back. It works in a tunnel with no signal. If the time is off, tap the stop you are at. The same button is in "Your trip now".
- **Stop on the way.** Choose pharmacy or groceries and how long you need. The app lists shops near the stations of your trip, the minutes each one adds, a second fare if you must pay one, and the hours when they are known. The steps of a trip have a button for it too.

**New to New York** is a tile in the Menu: short lessons, and a switch that adds simple explanations to every trip. **Read aloud** on a trip reads its steps in your language.

**How late is it usually?** appears on a trip after a few days of counting. GitHub does the counting for free, every quarter of an hour.

When it helps, the Trip screen also offers **Bus and train together** in one trip.

A page that describes every feature: https://crunckcode.github.io/n-indicator/features.html

## The other screens

- **Stations:** the next trains at any station. It also has nearby buses and Citi Bike, elevators and street exits.
- **Map:** the city map and a suburbs map. Tap a station to see its trains.
- **Menu:** a search bar, six tiles, and everything else in groups that open with a tap. **Settings** has language (English, Spanish, Hindi, Chinese), light or dark look, text size, voice, home and work. **Service changes and help** has the official pages and phone numbers.
- **Home and work:** set both in Menu, Settings. Two buttons, Home to Work and Work to Home, then come first on the Trip screen.

## An account, if you want one

The first screen asks you to log in. You never need an account to find a train: tap **Continue without an account** and the app opens, and does not ask again. You can log in later with the round button at the top. You can continue with Google, or type your email address and get a code of 6 digits. There is no password, and your account is made the first time. Your saved trips, home, work and settings are then kept safe and come back when you log in on another phone. The same email address opens the same account both ways.

- **Log out** leaves your trips on the phone.
- **Delete account** deletes your account and everything in it, for good. You can also do it on the web: https://crunckcode.github.io/n-indicator/delete-account.html

Email appears once Deepak has turned it on.

## What the times mean

- **Live** means the time comes from the railroad right now.
- A time with no mark comes from the printed timetable.
- With no internet, every time is a timetable time.

## Android and iPhone side by side

| | Android | iPhone |
| --- | --- | --- |
| Routes, map, fares, addresses | Yes | Yes |
| Works without internet | Yes | Yes |
| Live subway, LIRR, Metro-North | Yes | Yes |
| Live PATH and NYC Ferry | Yes | No, timetable times |
| Live city buses (MTA) | Yes | Yes |
| Live NJ Transit | No, timetable times | No, timetable times |
| Alerts with the app closed | Yes | No. It shows the time to set in the Clock app |
| Home screen widget | Yes, trains from Harrison | No |

## If something is wrong

- **An alert did not ring on a Samsung phone.** Go to Settings, Apps, N-Indicator, Battery and choose Unrestricted.
- **It cannot find you.** Allow location for the app, or type an address.
- **No live times.** Check the internet connection. The timetable still works.
- **Old times.** Timetables end on certain dates in 2027, and the app then repeats the last week. The dates are in the About section.

## Privacy

Your location and the addresses you type stay on the phone. If you make an account, your name, email, saved trips, home, work and settings are also kept on our server until you delete it, but not where you have been. The other exceptions are the Google Maps and Street photo links, which send the place to Google, messages you choose to share, feedback you send, and rider reports. Feedback sends your words, the app version, the kind of phone and the language, and is deleted after 180 days. A report sends the station and your choice, not your name or location, and is deleted within a day. The full text is at https://crunckcode.github.io/n-indicator/privacy.html

---

# Part 2: How it was built

## The idea

People in Mumbai use m-Indicator to catch local trains. Deepak Chaudhary wanted the same for New York, starting from Harrison in New Jersey, where one trip can use PATH, the subway and a walk, each run by someone else.

Deepak decided what the app should do, tried each version and asked for changes. Claude, an AI assistant made by Anthropic, wrote and tested the code.

## Step by step

Versions 1 to 9.2 were made on 26 December 2026, versions 10 to 14 on 28 December, and versions 15 to 17 in the evening of the same day, and versions 18, 19, 21 and 22 on 29 December. Each version was finished and tested before the next one began.

| Version | What Deepak asked for | What was added |
| --- | --- | --- |
| 1 | An app like m-Indicator, with a map in the same style and famous places | Subway and PATH timetables, station boards, the drawn map, fares |
| 2 | Clear steps, the route shown on the map, no overlapping names | Numbered directions, several routes, highlighting, bold change stations |
| 3 | "Give it an address and it tells me the nearest station" | Address search that works offline, with walks at both ends |
| 4 | Live times | Live subway and PATH times, delays and notices |
| 4.1 | A professional logo | The N with a map pin |
| 5 | One app for everything, plus fastest and shortest routes | My location, alerts, sharing, distances, the credit |
| 6 | | NJ Transit trains, light rail, LIRR and Metro-North, and the suburbs map |
| 7 | | City buses, NYC Ferry and Citi Bike |
| 8 | | Spanish and Hindi, dark mode, widget, step-free routes, elevators, street exits |
| 9 | A professional look | The new design: the next train first, calm colors, one row of actions |
| 9.1 | It must suit a Galaxy S25 Ultra | Dark mode follows the phone, and Back closes panels |
| 9.2 | An iPhone version | The website that installs on the Home Screen |
| 10 | "Near the station we still cannot find the exact point" | Entrance finder, I'm lost, will I make it, new route when plans change, voice |
| 10.1 | Rider reports | Reports through a small server, which can also give iPhones live PATH times |
| 11 | Accounts and saved data | Sign in with Google, trips and settings that follow you to a new phone, home and work, account deletion, a privacy page |
| 12 | All the ideas from the list, a page for every feature, and log in on the front page | Usual trip warning, planned changes, bus and train in one trip, feedback, the features page |
| 13 | The rest of the first list | Airport mode, station toilets, what a week costs, I'm on my way, larger text, screen reader support, Chinese |
| 14 | Things the official app does not have | New to New York, underground mode, night route, meet in the middle, how late it usually is |
| 15 | A professional page to log in, with Google and email | The log in page, and a code by email instead of a password |
| 16 | A very professional interface that is easy to understand | Clearer trip cards and steps, and a menu with short groups |
| 17 | A login page from where everything starts | The log in page is the first screen, and you can go on without an account |
| 18 | Toilets are hard to find in New York, and often closed | The nearest toilet that should be open, an arrow to it, and the next one when it is closed |
| 19 | A simpler app, or a search for its features | A search that understands everyday words, and a Menu that fits on one screen |
| 21 | Live times for city buses and NJ Transit trains | Real times instead of printed ones. Off until the keys are in place and checked. |
| 22 | A button for the wrong train, and a stop at a shop on the way | Where to get off and how to get back, also with no signal. Pharmacies and food shops near the stations of a trip, with the minutes they add |

## Where the information comes from

Everything comes from official or open sources.

| Information | Source |
| --- | --- |
| Subway, bus, LIRR and Metro-North timetables, live times, elevators | MTA |
| PATH timetable and live times | Port Authority of New York and New Jersey |
| NJ Transit trains, light rail and buses | NJ Transit |
| Ferries | NYC Ferry |
| Bikes | Citi Bike |
| Subway entrances | New York State open data |
| Other entrances, one-direction stairs, small street maps | © OpenStreetMap contributors (Open Database License), partly through Overture Maps |
| Street addresses | Overture Maps Foundation |
| Coastline on the suburbs map | Natural Earth |

## How it works, in plain words

1. **The timetables are shrunk.** The official files are very large. Scripts turn them into small files that fit on a phone, so the app needs no internet.
2. **The phone plans the trip itself.** It first finds every station you can reach on one train, then with one change, then two, and keeps the best.
3. **Live times are laid on top.** When there is internet, the app replaces the printed times with live ones and searches again.
4. **The map is drawn by a script.** It places every line and name, and another script checks that no names overlap.
5. **One set of pages does everything.** The website, the iPhone version and the Android app use the same pages. The Android app adds alerts, the widget and more live times around them.

## How it was tested

- Every subway and PATH station was searched and opened through the real screens, and so were the suburban stations and ferry docks.
- Station boards were compared with the official timetable files.
- 300 street addresses were tried from start to finish.
- All 496 subway platforms were compared with the state's own list of step-free stations.
- Every screen was checked for cut-off text in three languages and several phone sizes, in light and dark.
- The app was tested with no internet, with broken live feeds, and with location turned off.
- Deepak runs it on a Galaxy S25 Ultra. The iPhone version was tested in the engine Safari uses, but not yet on a real iPhone.

The tests found real mistakes, and they were fixed. Two examples: one station was wrongly marked step-free, and the widget showed a train during the hour that is skipped when the clocks change in March.

## Keeping it up to date

Timetables expire, and the first to end is the MTA bus timetable on 2 January 2027. To refresh them or to change the app, open this folder in VS Code and ask Claude. It reads `CLAUDE.md`, which has every step.

---

Developed by **Deepak Chaudhary**. N-Indicator is not connected with the MTA, PATH, NJ Transit, NYC Ferry, Citi Bike or m-Indicator.
