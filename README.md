# Everything ☕

A cozy personal Android app for the whole of life admin: **money**, **tasks** and a little **lift** when you need one.
All data stays on your phone. Nothing is uploaded anywhere.

| Home | Money | Tasks | Lift |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Money](docs/screenshots/money.png) | ![Tasks](docs/screenshots/tasks.png) | ![Lift](docs/screenshots/lift-dark.png) |

## What's inside

**🏠 Home** – a greeting, today's line of encouragement, money at a glance, paydays and loans coming up, and today's tasks.

**👛 Money** (default currency Rs / PKR, changeable in Settings)
- **Accounts**: cash, banks, JazzCash/Easypaisa wallets, cards, with live balances and transfers between them.
- **Transactions**: income, expenses and transfers with categories, notes, search and month-by-month history.
- **Salary & bills**: each salary (office, your companies) and monthly bills. On payday you get a reminder and one tap records it (edit the amount if it was different).
- **Budgets**: monthly limits per category. Bars turn honey at 80% and rose when you go over, and it tells you how much you can spend per day.
- **Borrow & lend**: who you owe and who owes you, due-date reminders, partial repayments and history.
- **Savings goals**: target, deadline and how much to save each month.
- **Charts**: where the money went this month and the last six months of income vs spending.

**✅ Tasks**
- **Spaces** for each part of your life: *Office*, *My Companies*, *Personal Projects* (rename them or add one per company).
- **Projects** inside each space, **tasks** with priority, status (to do / doing / done), due date and time, notes and a checklist.
- Quick add, a *Focus* list of today and overdue, *This week*, progress bars, and reminder notifications at the due time.

**🌼 Lift**
- Tell it how you feel (down, stressed, tired, anxious, stuck, lonely, need a smile) and it shows a line picked for that mood: 136 built-in quotes and kind reminders.
- **Fresh** pulls a new quote from the internet (ZenQuotes.io) and quietly falls back to the built-in set when offline.
- Save favourites, write your own lines (a verse, a dua, something your mother says), share them, and a one-minute **breathing** exercise.

**⚙️ Settings** – your name, light ("Morning tea") / dark ("Cocoa night") theme, currency and 1,250,000 vs 12,50,000 number style, fingerprint/PIN app lock, reminder switches, and **backup / restore** to a file (save it to Google Drive or WhatsApp yourself).

## Install on your Android phone

1. Get the APK:
   - from this repo's **Actions** tab → latest *Android APK* run → **Artifacts** → `Everything-apk` (unzip it), or
   - from a GitHub release if one is attached.
2. Copy `Everything.apk` to your phone and open it. Allow "Install unknown apps" for your file manager or browser when Android asks.
3. Open **Everything**. Allow notifications so payday, bill, loan and task reminders work.

If Android says **"App not installed"**: make sure you're using the latest `Everything.apk` (it works on 32-bit and 64-bit phones), that the download finished, and that the phone has at least 200 MB free. If an older copy of Everything is installed, uninstall it first. If Play Protect warns you, tap **More details → Install anyway**.

> Back up regularly from **Settings → Save a backup**. Uninstalling the app deletes its data.

## Develop

Requirements: Node 22+. For building an APK locally you also need JDK 17+ and the Android SDK.

```bash
npm install
npm run web            # quickest way to look at it in a browser
npx expo run:android   # on a connected phone or emulator
npm test               # unit tests for money maths, dates, budgets, loans, backups, quotes
npx tsc --noEmit       # typecheck
```

Build a release APK yourself:

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# -> android/app/build/outputs/apk/release/app-release.apk
```

Signing: the CI build signs the APK with your own key when the repo has three Actions secrets, `ANDROID_KEYSTORE_BASE64` (the `.jks` file, base64), `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS`. Without them it falls back to React Native's public debug key, which Play Protect and some phones' security apps (e.g. Tecno/Infinix) refuse to install. Keep the same key forever: Android only installs an update over an app signed with the same key.

### Project layout

```
src/app/          screens (Expo Router): (tabs)/ for the 5 tabs, money/, tasks/, lift/ for the rest
src/components/   cozy UI kit (cards, chips, amount input, pickers, charts, task rows)
src/db/           SQLite schema, migrations and queries
src/lib/          money formatting, dates, budgets/loans/salary logic, reminders, backup
src/data/         built-in quotes and default categories/spaces
src/theme/        colours and fonts (Fraunces + Nunito)
__tests__/        unit tests
```

Money is stored as whole paisa (integers) so totals never drift. Dates are stored as `YYYY-MM-DD` in local time.
