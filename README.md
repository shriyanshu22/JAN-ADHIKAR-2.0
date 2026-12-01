# Jan Adhikar 2.0

Jan Adhikar is a **vanilla HTML, CSS, and JavaScript hackathon demo** for citizen grievance submission, complaint tracking, and grievance root-cause intelligence. It runs as a static site and does not include a production server or government service integration.

## Run locally

From this folder, start a local static server:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000>. Keep the server terminal open while using the app. Stop it with `Ctrl+C`.

The page loads Leaflet, map tiles, and web fonts from external CDNs/services, so maps and fonts need an internet connection. Core page assets are local.

## Demo areas

- Home page and synthetic grievance heatmap
- Citizen complaint filing and tracking flows
- Administrator intelligence dashboard
- Officer dashboard and intervention controls
- English and Hindi complaint intelligence
- Light and dark themes

Administrator and officer sign-in credentials are demo-only and displayed in the application. They are hard-coded client-side and provide **no real authentication or access control**.

## Data and privacy

- The bundled grievance dataset is synthetic demonstration data. Intelligence findings are hypotheses for review, not verified causes.
- Demo submissions, theme choice, and intervention decisions use browser `localStorage`; they remain in that browser profile and are not sent to a project backend.
- Do not enter real personal, health, financial, or otherwise sensitive information. Browser storage is not a secure records system and has no server-side access controls, backups, or retention policy.
- Voice, SMS, mapping, and officer actions shown in this demo may be simulated. No real government workflow, blockchain, or case system is connected.

## Tests

Requires Node.js. Run the existing test suite from this folder:

```powershell
node --test tests/*.test.js
```

Check JavaScript syntax:

```powershell
node --check intelligence.js
node --check intelligence-ui.js
```

## Deployment readiness

Suitable for a hackathon demonstration as a static site. It is **not ready for production handling of citizen grievances**. Production use requires, at minimum, a secure backend and database, real authentication and authorization, server-side validation, protected sensitive data, operational monitoring and backups, and approved integrations. The demo credentials, local-only persistence, external CDN dependencies, and simulated workflow actions must be replaced or addressed before any real public-service deployment.

`index_backup.html` is a preserved project backup; the active application entry point is `index.html`.
