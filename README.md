# Haulcast

React, Leaflet and Django trip comparison. Start with the labeled Chicago–Detroit simulation. **Find routes** always requests live data. Select a route card, expand its checkpoints and click a row to zoom. The slider changes corridor shading while checkpoint dots retain arrival risk.

## Project layout

| Path | Contents |
| --- | --- |
| frontend/src/App.jsx | Trip form, search state, route cards and checkpoint details |
| frontend/src/components/MapView.jsx | Leaflet layers, route selection and forecast playback |
| frontend/src/presentation.js | Shared colors, risk labels and time formatting |
| frontend/src/styles/ | Responsive application styles |
| backend/ | Django settings, URLs, views, WSGI entry point and Python requirements |
| backend/services/ | Planner, routing, forecast, risk scoring, HTTP client and demo data |
| tests/ | Python unit and API tests plus the browser smoke test |
| scripts/ | Live walkthrough capture script |
| docs/ | Walkthrough transcript |
| Dockerfile | Multi-stage production build |

Run commands from the project root. The root package.json manages the frontend build and test commands. The build generates dist/, which Django serves alongside the API.

## Run locally

Use Python 3.14, Node 24+ and npm on Linux or macOS.

```sh
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:8000. Rebuild after frontend edits and restart Gunicorn. For a browser smoke test run `npx playwright install chromium` and `npm run smoke`. It intercepts network requests and uses the Django test client. With the server running, `node scripts/capture.cjs` exercises live data and captures the walkthrough views in /tmp. See docs/walkthrough.txt for narration.

## Deployment

Build the included Dockerfile from the repository root. Set PORT if the platform uses a port other than 8000. No database or API keys are required. For local Docker use `docker build -t haulcast .` then `docker run --rm -p 8000:8000 haulcast`. For Railway connect this repository, deploy the Dockerfile and generate a public domain. Use HTTPS and rate limiting for public access. Confirm provider usage limits before production traffic.

## How decisions work

- GET /api accepts origin, destination, start (Unix seconds), load (lb), step (10, 25 or 50 miles). The UI uses browser local time throughout. Departure is limited to 12 days ahead. Forecast coverage must include arrival and the full slider.
- Photon resolves the first match. Include state or country and check endpoints. OSRM driving alternatives are supplemented with offset waypoints if needed. Geometry duplicates are skipped. Alternatives can overlap or take long detours. If fewer than three are available the request fails.
- Accumulate OSRM segment distances and durations, interpolate within segments and include both endpoints. Open-Meteo provides hourly 10 m wind in mph and rain, showers and snowfall in inches. Add showers to rain. Linearly interpolate at ETA and each hour from departure through +48. Missing coverage fails the search. The heatmap blurs checkpoint values along the paths and is an approximation between samples.
- Score the maximum hazard from 0 to 4. Wind bands begin at 25/35/45/55 mph. Rain bands begin at 0.10/0.25/0.50 and above 1.00 in/h. Snow bands begin at 0.5/1/2 and above 3 in/h. Shared boundaries use the higher band. Wind at least 35 mph with over 40,000 lb raises risk to at least Severe. At least 45 mph with over 30,000 lb blocks travel.
- Assign each interval its worse endpoint. Exclude blocked routes, then minimize Severe miles, High miles, distance-weighted mean score and driving time in order. No recommendation if all routes are blocked.

## Limits

General driving estimates omit truck restrictions, traffic and breaks. Verify restrictions, closures and official weather warnings independently. Public services can throttle requests, particularly on long trips at 10-mile spacing. Locations go to Photon, OSRM and Open-Meteo. Map tiles © OpenStreetMap contributors (https://www.openstreetmap.org/copyright). Weather from https://open-meteo.com/ under CC BY 4.0.
