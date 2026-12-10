<div align="center">
  <img src="./app/icon.svg" width="72" height="72" alt="BaySync bus logo">
  <h1>BaySync</h1>
  <p><strong>Find the right bus. Head to the right bay.</strong></p>
  <p>A mobile-friendly boarding prototype for Batangas City Grand Terminal.</p>
  <p>
    <img src="https://img.shields.io/badge/Next.js-16-123d31?style=flat-square&amp;logo=nextdotjs&amp;logoColor=white" alt="Next.js 16">
    <img src="https://img.shields.io/badge/Node.js-22-30654d?style=flat-square&amp;logo=nodedotjs&amp;logoColor=white" alt="Node.js 22">
    <img src="https://img.shields.io/badge/Status-Thesis%20prototype-406d56?style=flat-square" alt="Thesis prototype">
  </p>
  <p><strong><a href="https://bay-sync-six.vercel.app/">Open the live demo ↗</a></strong> · <a href="#try-the-pilot">Demo walkthrough</a> · <a href="#run-locally">Local setup</a></p>
</div>

---

## What BaySync shows

BaySync explores how a commuter could check whether a bus is at the terminal and see where to board. The desktop site pairs an operator pitch with an interactive phone preview. On mobile, the preview fills the screen.

| View | What you can do |
| --- | --- |
| **Bus board** | Search by destination, operator, or bay. Open a bay to see its status, route, elapsed dwell time, and historical dwell reference. |
| **Operators** | Search 11 names drawn from published terminal and city records. |
| **Saved** | Reopen routes saved on your device. |
| **Activity** | Review bay events and simulated alerts for routes you follow. |

## Try the pilot

1. **Find a bus.** Search `PITX–ACTEX` and open Bay 1 to see the verified route and how long the bus has been at the bay.
2. **Advance the simulation.** Select **Next event** beside the phone on desktop or inside **Activity** on mobile. Watch Bay 2 detect a bus whose route cannot be verified.
3. **Watch the placard change.** Bay 1 switches to PITX via Interior while its dwell clock continues. Open the route and follow alerts to see the next departure notification.
4. **Replay the outage.** BaySync holds the last verified reading while the node is offline. After reconnection, the departure appears with its original timestamp. Continue until Cubao is confirmed at Bay 2.

**Reset** restarts the scenario and keeps your saved routes and alert preferences.

> [!NOTE]
> This is a browser-based thesis prototype of a proposed Android passenger app. Bay assignments, route activity, dwell times, and notifications are simulated. Operator names come from public records and do not imply pilot participation or current service. Hardware telemetry and push notifications are outside this demo.

## Run locally

Use **Node.js 22.x** and npm. The demo runs without environment variables.

~~~bash
git clone https://github.com/Yoshi-dev-mode/BaySync.git
cd BaySync
npm ci
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). Use `npm test` to check the simulated bay events and `npm run build` to compile a production build.

### Deploy to Vercel

Import the repository into Vercel with the **Next.js** preset and **Node.js 22.x**. Set the root directory to the folder containing `package.json`.

### Operator directory sources

- [Batangas City Socio-Economic Physical and Political Profile, Table 75](https://batangascity.gov.ph/web/images/SEPPP/SEPPP2023.pdf#page=204)
- [Batangas City Grand Terminal public route listings](https://busmaps.com/en/philippines/public_transit-stop-Batangas-City-Grand-Terminal-13422762781122382602)
- [Published Batangas City Grand Terminal advisory summary](https://2gobusandferries.com/batangas-city-grand-terminal-bus-schedule-fares-2026/)
