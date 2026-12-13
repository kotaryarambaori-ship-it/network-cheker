# Network Checker

Android network diagnostics app with a lightweight Express API. No database or API key is required.

## Features
- Shows mobile carrier/operator and network type where Android exposes them.
- Checks whether the configured API can be reached.
- Measures ping, download and upload speed against your own backend.
- Reads signal strength when the Android device/API exposes it.
- Recent test history is kept in the app; the backend does not store test history.

> Carrier name is device/SIM information, not a guarantee of which SIM is carrying mobile data on every dual-SIM device. Android permissions and OEM restrictions can limit signal/operator details. Speed tests measure the path to this server and are not carrier-certified measurements.

## Backend deploy (Render)
1. Create a Web Service from this repository.
2. Set region to Oregon, root directory to `backend`, build command to `npm install`, and start command to `npm start`.
3. No environment variables or database are required. Render supplies PORT automatically.
4. After deploy, open `https://YOUR-SERVICE.onrender.com/api/health`.

## Android app setup
1. Install Node.js 20+ and EAS CLI.
2. Run `npm install`.
3. Replace `extra.apiBaseUrl` in `app.json` with your deployed backend URL.
4. Run `npx expo prebuild` then `npx expo run:android` for a local native build, or configure EAS and run `eas build --platform android --profile preview`.
5. Install the generated APK on your Android phone.

A development/production Android build is required; Expo Go is not sufficient for all native carrier/signal APIs.

## Local backend
```bash
cd backend
npm install
npm start
```
