# TrueFit

Workout and health app for iOS and Android (Expo SDK 58).

## See it on your phone

1. Install **Expo Go** from the App Store / Play Store.
2. `npm install` then `npx expo start`
3. Scan the QR code (iPhone: Camera app, Android: Expo Go). Phone and PC must be on the same Wi-Fi; if not, use `npx expo start --tunnel`.

## Features

- **Health** – weight, height, BMI, calorie goal, today's schedule.
- **Week** – weekly overview; schedule items with days and time; tap the circle to check off.
- **Calories** – snap a photo (Claude estimates calories) or enter manually.
- **Workouts** – workout templates, live session logging (weight × reps), records: max weight per rep count.
- **Settings** – lb/kg (weights are stored in kg, so switching converts everything), Claude API key, Google Calendar sync, reminders.

Reminders fire weekly at each item's time. Google Calendar sync writes recurring events to the phone's calendar; choose your Google calendar so it syncs to Google.

## Tests

`npm test`

## Later

- NFC token check-off (replaces the manual tap in `src/components/task-row.tsx`).
