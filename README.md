# Network Checker

Android network diagnostics app with an Express API and PostgreSQL-backed test history.

## Features
- Shows mobile carrier/operator and network type where Android exposes them.
- Checks whether the configured API can be reached.
- Measures ping, download and upload speed against your own backend.
- Reads signal strength when the Android device/API exposes it.
- Stores test history in PostgreSQL when DATABASE_URL is configured.

> Carrier name is device/SIM information, not a guarantee of which SIM is carrying mobile data on every dual-SIM device. Android permissions and OEM restrictions can limit signal/operator details. Speed tests measure the path to this server and are not carrier-certified measurements.

## Backend deploy (Render)
1. Create a PostgreSQL database in Render (Oregon recommended).
2. Create a Web Service from this repository, root directory `backend`, build command `npm install`, start command `npm start`.
3. Add environment variables:
   - `DATABASE_URL`: Internal Database URL from your Render PostgreSQL database (same region).
   - `PGSSL`: `true` if required by your database provider.
4. After deploy, open `https://YOUR-SERVICE.onrender.com/api/health`.
5. Run the SQL in `backend/schema.sql` once in the database query tool.

## Android app setup
1. Install Node.js 20+ and EAS CLI.
2. Run `npm install`.
3. Replace `extra.apiBaseUrl` in `app.json` with your deployed backend URL.
4. Run `npx expo prebuild` then `npx expo run:android` for a local native build, or configure EAS and run `eas build --platform android --profile preview`.
5. Install the generated APK on your Android phone.

The app uses a native device-info package. A development/production Android build is required; Expo Go is not sufficient for all native carrier/signal APIs.

## Local backend
```bash
cd backend
npm install
npm start
```
Set `DATABASE_URL` before starting if you want persistent history.
