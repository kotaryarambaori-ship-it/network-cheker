# Network Checker

An Android app (Expo / React Native) with a small online Express API. It does not require a database or third-party API key.

## App features
- Reads the SIM/operator name and network type where Android makes them available.
- Requests Android phone permission before attempting SIM/signal details.
- Checks whether the configured Render backend is reachable.
- Measures ping, download and upload speed against the configured backend.
- Keeps the last 10 test results in app memory for the current session only.

## Important limitations
- Android version, manufacturer, SIM configuration and permissions can limit carrier and signal information. The app does not identify a vehicle, person or precise location.
- The status indicator means the configured backend is reachable; it is not a complete independent diagnosis of every internet route.
- Speed results measure the path between the phone and this Render service. They are not certified measurements from Jio, Airtel, Vi or BSNL.
- No database is configured. Test history is not uploaded or permanently stored.

## Render backend
This repository includes `render.yaml`. Create/sync the Blueprint using:
- Region: Oregon
- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm start`
- Environment variables: none required (Render supplies `PORT`).

Health check:
`https://network-checker-api-x46u.onrender.com/api/health`

## Android setup
Requirements: Node.js 20+, Android Studio (for local Android builds), and an Expo/EAS account for cloud APK builds.

1. Install dependencies: `npm install`.
2. Confirm `expo.extra.apiBaseUrl` in `app.json` is set to your live Render API URL.
3. Install EAS CLI: `npm install -g eas-cli`.
4. Sign in: `eas login`.
5. Build an installable APK: `eas build --platform android --profile preview`.
6. Open the build URL from EAS on your Android phone and install the APK.

For a local native build, run `npx expo prebuild` then `npx expo run:android`. Expo Go does not include every native module used here.

## Run backend locally
```bash
cd backend
npm install
npm start
```
