# BaySync pilot demo

BaySync is a Next.js App Router website that presents an interactive mockup of the proposed Android passenger app for Batangas City Grand Terminal. The desktop presentation stays in one viewport, with scrolling inside the phone preview. On phones, the app fills the screen. The startup animation respects the device's reduced-motion setting.

## Run locally

With Node.js 22 installed, run these from the extracted project directory.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm test` for the pilot scenario checks and `npm run build` to verify the production build.

## Deploy to Vercel

Push the extracted project to a Git repository and import that repository into Vercel. Use the **Next.js** framework preset and **Node.js 22.x**. If the project lives inside a larger repository, set the Root Directory to the folder that contains this `package.json`. Leave the build settings at their defaults and deploy. The demonstration requires zero environment variables.

## Present the pilot

1. Open Bay 1 and show the verified route, current dwell, and historical dwell reference. Search `PITX–ACTEX` to show route-specific filtering.
2. Select **Next event** beside the preview on desktop or in **Activity** on mobile. Bay 2 moves from verifying to occupied with an unknown route. Use **Bus board** to inspect each change.
3. Advance to the placard swap. Bay 1 switches to PITX via Interior while its dwell start stays the same. Open Bay 1 and follow alerts for the Interior route.
4. Advance through the outage and reconnection. The app freezes Bay 1’s last reading while the event is queued. After reconnection, the departure appears with the original timestamp and generates a demo alert for the followed route.
5. Continue until Cubao is confirmed in Bay 2. **Reset** restarts the timeline and preserves locally saved preferences. Open **Operators** to browse and search the public operator directory.

Bay assignments, routes shown at those bays, event times, and dwell data are simulated. Directory entries are public operator names and do not imply participation in the pilot or current service coverage. Historical dwell uses sample completed visits grouped by active route and arrival hour. The demo shows an average when at least three samples are available. Actual ESP32 telemetry, an Android build, and FCM delivery are outside this web demo.

## Operator directory sources

- [Batangas City Socio-Economic Physical and Political Profile, Table 75](https://batangascity.gov.ph/web/images/SEPPP/SEPPP2023.pdf#page=204)
- [Batangas City Grand Terminal public route listings](https://busmaps.com/en/philippines/public_transit-stop-Batangas-City-Grand-Terminal-13422762781122382602)
- [Published Batangas City Grand Terminal advisory summary](https://2gobusandferries.com/batangas-city-grand-terminal-bus-schedule-fares-2026/)
