# გლდანი / Gldani

A living architectural drawing of Gldani, Tbilisi: an ink axonometry with a rendered model on top, driven by real data.
4,797 buildings with heights, ten microdistricts, both lakes, Bertubani, 55,000 trees, 42 bus and minibus routes, live weather, sunlight and a physically based rainwater model. Georgian and English, desktop and phone.

| Sheet | What it does |
|---|---|
| 1 District | Microdistrict figures, building cards, search, green cover, building heights, places |
| 2 Transport | Routes, stops, live vehicles and arrivals (needs the relay below) |
| 3 Weather | Current and forecast weather and air quality; the light, rain, snow, fog and wind follow it |
| 4 Rainwater | Simulates runoff for a chosen storm; click to read the depth |
| 5 Sun and shade | Hours of direct sun for a day; click to read a point |
| 6 Section | A true cut through terrain and buildings |

Drag to move, scroll to zoom, right-drag or two fingers to turn and tilt. Keys: arrows, `+` `-`, `Q` `E`. The address bar always holds a link to the current view.

## Run and publish

```bash
npm install
npm run dev
```

`npm test` runs the checks, `npm run build` writes a static site to `dist/` that works from any folder or host. For GitHub Pages: push to `main`, then set *Settings → Pages → Source* to **GitHub Actions**. The workflow in `.github/workflows/pages.yml` does the rest.

## Live buses

The map reads vehicles from a small relay in `proxy/`, which asks TTC once every 8 seconds for all visitors together and keeps the access key out of the browser. Until it is connected, the site says so and shows no vehicles; "Preview movement" is labelled as a preview.

1. Get access to the vehicle feed from TTC. TTC publishes no developer terms, so ask them before a public launch.
2. Deploy the relay, for example on Cloudflare Workers (free plan): `cd proxy && npx wrangler secret put TTC_KEY && npx wrangler deploy`
3. Put its address in `public/config.json`: `{ "transit": "https://gldani-buses.<you>.workers.dev" }`

TTC sends no cross-site headers, so a browser cannot read the feed directly and the relay is required. Checked against the real feed on 25 December 2026 in the morning service (08:02 to 08:08): 157 vehicles on 40 of the 41 routes in the relay's area (all but 518), about 85 of them on the map. Vehicle ids are stable, each vehicle reports every 9 to 27 seconds, and in the app every vehicle sat on its route line, none faced against its reported heading and none moved faster than 60 km/h. A little under half report no heading; nearly all of those were standing still. Between reports a vehicle's place is an estimate: it glides to its last reported point and, if the next report is late, rolls on more and more slowly, never past its next stop. `tests/mock-ttc.mjs` is a stand-in for testing without TTC.

## How the water is calculated

- **Flow:** 2D local-inertial shallow water equations on a 5 m grid, 0.4 s steps (Bates et al. 2010; de Almeida et al. 2012), on the graphics card. The water balance closes to 0.001 %.
- **Storms:** GEV fit to 107 complete years (1881–2025) of daily rain at the Tbilisi gauge. Shorter durations follow depth ∝ t^0.37 (SNiP 2.04.03-85, Kura basin). Check: it rates 100 mm in 3.5 h, about the storm of 13 June 2015, at 290 years; Georgia's environment agency said 300.
- **Losses:** USDA curve numbers by land cover for clay loam (SoilGrids), three soil moisture states.
- **Upstream:** 26 catchments (30.6 km²) enter at the model edge through SCS unit hydrographs with areal reduction.
- **Terrain:** ALOS AW3D30 + NASADEM with rooftops removed, mapped streams carved in, streets lowered by a kerb, buildings as obstacles, mapped archways open.

| Check | Result |
|---|---|
| Still water over rough ground | stays still |
| Rain on a slope, exact solution | 1–2.3 % of peak flow |
| Flood wave, exact solution | 5–11 cm of 1.47 m (known limit of the method) |
| Browser against reference solver | 0.03 mm median, 9 mm worst; 12,552 cells |
| Sun hours against an independent ray trace | 0.13 h median, 21 December |

**Limits.** Satellite terrain can be off by a few metres, and the real storm drains are not mapped, so their share is an assumption you set. Use it to understand where water tends to go, not for design.

## Data

| Layer | Source | Licence |
|---|---|---|
| Buildings, streets, stops, routes, places | OpenStreetMap, 24 December 2026 | ODbL |
| Route 323, not yet in OpenStreetMap | TTC, 25 December 2026 (`pipeline/ttc_routes.json`) | used with TTC's permission |
| Heights: 821 counted, 3,550 estimated, 426 typical for type | OpenStreetMap floors; 3D-GloBFP | ODbL; CC BY 4.0 |
| Trees and shrubs | Meta and WRI canopy height, 1 m | CC BY 4.0 |
| Greenness | Copernicus Sentinel-2, 31 July 2025 | free, attribution |
| Terrain | ALOS AW3D30 © JAXA; NASADEM | free, attribution; public domain |
| Rain, soil | NOAA GHCN-Daily; ISRIC SoilGrids | public domain; CC BY 4.0 |
| Weather, air | Open-Meteo, CAMS | CC BY 4.0, free for non-commercial use |

Estimated floors are within one floor for 74 % of apartment blocks and 91 % of low buildings (leave-one-out test on 821 known ones). Every building card says where its height comes from. Windows, roof details, street lamps and lit flats are drawn by rule. The files in `public/data` derive from OpenStreetMap and stay under the ODbL.

To refresh the data: `pip install -r pipeline/requirements.txt`, then in `pipeline/` run `fetch.py`, `terrain.py`, `greenness.py`, `build.py`, `hydro.py`. `solver.py` runs the water tests.
