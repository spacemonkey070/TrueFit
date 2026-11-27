# TrueFit

A workout and health app for iOS and Android (Expo / React Native) where you **check off tasks by scanning an NFC token**.

## Features

| Area | What it does |
| --- | --- |
| **Health** (home) | Weight log with trend, height, BMI, today's calories vs. goal, today's plan |
| **Week** | Weekly overview of every scheduled task, completion per day, prev/next week |
| **Tasks** | Set days and a time for each workout or habit, link an NFC token, reminder notifications |
| **NFC check-off** | A task is only marked done when you scan its token (or any registered token) |
| **Workouts** | Workout templates → *Start* pulls up today's workout, prefilled with last session's weights, and you log weight × reps per set |
| **Records** | Per exercise: max weight at the fewest reps, best weight for each rep count, estimated 1RM, history |
| **Calories** | Snap a meal photo → Claude estimates items, calories and macros (editable before saving), or enter food manually |
| **Google Calendar** | Pushes each task to your primary calendar as a weekly repeating event |

All data is stored on the device (AsyncStorage). Secrets (Anthropic key, Google token) go in the OS secure store.

## Running it

NFC needs native code, so **Expo Go won't work**. You need a development build:

```bash
npm install
npx expo run:android        # or: npx expo run:ios  (needs a Mac + Xcode)
# or build in the cloud:
npx eas-cli@latest build --profile development --platform android
```

Then `npx expo start` and open the dev build.

- **iOS:** NFC tag reading needs a physical iPhone and a paid Apple Developer account (for the NFC Tag Reading capability).
- **Android:** any phone with NFC. Emulators have no NFC. Turn on *Settings → Allow check-off without NFC* to test there.

## NFC tokens

Any NTAG213/215/216 sticker, card, or key fob works (cheap and easy to buy online). The app reads the tag's hardware UID, so tags don't need to be written or formatted.

1. Settings → *NFC tokens* → give the token a label → **Scan to register token**
2. When creating a task, pick which token must be scanned (or "Any token")
3. Tap **Scan** next to a task on the Health or Week screen and hold the phone near the token

## Photo calorie estimates (Claude)

Settings → *Photo calorie estimates* → paste an Anthropic API key (from console.anthropic.com). Photos are shrunk to 1024 px and sent to `claude-opus-5-5`, which returns structured JSON: each item with its portion, calories, protein, carbs and fat. Server-side refusal fallback is on. You review and edit every estimate before it's logged.

> The key is stored only on the phone, so this setup suits a personal app. Before releasing TrueFit to other people, move the API call to a small backend so the key never ships in the app.

## Google Calendar sync

1. In Google Cloud Console: create a project, enable the **Google Calendar API**, and set up the OAuth consent screen (add yourself as a test user).
2. Create OAuth client IDs: **iOS** (bundle id `com.truefit.app`), **Android** (package `com.truefit.app` plus your signing SHA-1), and **Web** (optional).
3. Copy `.env.example` to `.env`, fill in the IDs, and rebuild.
4. Settings → **Connect Google Calendar** → **Sync now**. Sync again after you edit tasks. Deleted tasks are removed from the calendar on the next sync.

The access token lasts about an hour. After that, the app asks you to reconnect.

## Project layout

```
src/app/            screens (Expo Router)
  (tabs)/           Health, Week, Workouts, Calories, Settings
  task/[id]         create/edit a scheduled task
  workout/[id]      create/edit a workout template
  session/[id]      live workout logger
  exercise/[name]   records and history for one exercise
  food-add          photo or manual food entry
src/lib/            store, NFC, notifications, calendar, Claude vision, records
src/components/     UI kit and theme
```

`npm run typecheck` runs TypeScript.
