# გლდანი / Gldani

A living 3D map of Gldani, Tbilisi, close enough to reality to walk through: Soviet panel blocks by series, real streets, bus stops and trees, driven by real data. Ten microdistricts, both lakes and Bertubani; 4,797 buildings, 109,000 trees and shrubs, 42 bus and minibus routes, 1,114 places. Georgian and English, desktop and phone.

**Open it:** https://irakli-research.github.io/gldani-map/

| Section | What it does |
|---|---|
| District | Microdistricts, figures, history, projects, city works, photos, nature, earthquakes, climate, sources |
| Places | Shops, schools, pharmacies and everything else, with what is open now |
| Transport | Routes, stops, live vehicles, arrivals, vehicle models (needs the relay below) |
| Weather | Current and forecast weather and air; light, rain, snow, fog and night follow it |
| Rainwater | Simulates runoff for a chosen storm; click to read the depth |
| Sun | Hours of direct sun for a day; click to read a point |
| Construction | Year slider from 1968: blocks rise in the year they were built, planned ones stand see-through |
| Analysis | Colours blocks by floors, year, series, use and distance to a stop, shop or park; greenness and surface heat from satellites; contours; a true section through terrain and buildings |

Drag to move, scroll to zoom, right-drag or two fingers to turn and tilt; the walking button puts you on the street (arrow keys or W A S D). The address bar always holds a link to the current view.

## Run and publish

```bash
npm install
npm run dev
```

`npm test` runs the checks, `npm run build` writes a static site to `dist/` that works from any folder or host. A push to `main` publishes it to GitHub Pages (`.github/workflows/pages.yml`). `tests/ui.mjs` and `tests/shot.mjs` take screenshots of the app and of the bare 3D view.

## How it is drawn

Plain WebGL 2 through three.js with its own shaders: nested ground maps painted from vector streets, fitted to the view so that their pixels are about as fine as the screen's (5 cm close by), windows, loggias and balconies planned per wall from the building's series, instanced trees and street furniture, three sun shadow maps with edges that widen with distance, light bounced between buildings, a physical sky, ambient occlusion and bloom. A view costs 1 to 2 million triangles in about 300 draw calls. Small things are drawn until they are about three pixels large (`reach()` in `src/gfx/common.js`, shorter on phones), and what replaces a model farther away keeps its colours. Resolution adapts to keep the frame rate while the view moves and comes back when there is room (`src/gfx/pace.js`); on a computer a resting view is always drawn in full, and there are four quality steps in the settings.

## Interface and marks

- **Focus and dashboard.** Choosing a microdistrict keeps it sharp and blurs what is around it with a soft edge (`src/gfx/zone.js`, last pass in `src/gfx/post.js`), while its dashboard rises card by card beside it. `src/ui/board.js` holds the parts, `src/ui/hub.js` is the district's, `src/ui/boards.js` says which kinds of things have one. The focus takes any outline.
- **The Big Lake** (`src/lake`) has a dashboard of its own in seven parts, fetched the first time the lake is chosen. `text.js` holds the words, in which `[key|words]` is a place that the map flies to and lights up (`places.js`); `facts.js` the numbers and sums; `scene.js` what the map shows with each part; `shore.js` the moving shore and the waves round a place; `board.js` the cards. Facts come from the 2024 study by GAMMA Consulting for Tbilisi City Hall, which is cited and not published here. Every card says whether something was measured then, taken from the study, only advised, is known today, was told by residents or was worked out by us. The seventh part tells how an initiative group of residents led the way to the refilling, from the press; it names no members, and what only residents tell is marked as such. `pipeline/lake.py` measures the lake in Landsat and Sentinel-2 images and makes a shore for every 10 cm of water, `pipeline/lakeplaces.py` finds the places; both write `public/data/lake.json`.
- **Marks.** Block numbers, stops and places stand on poles in the scene: `src/ui/labels.js` decides what is shown and how near it counts, `src/ui/marks.js` draws the poles and the writing and moves them, `src/gfx/glass.js` draws the liquid glass behind the writing: the finished picture once more, small and strongly blurred in the middle, clearer and bent at the rim like in a lens, with a gleam that moves as the map turns; it costs little and works on phones too. Near marks are clear, far ones shrink and fade; hidden ones do not show. A block shows its number, a place its name and a stop only its sign; a mark opens to tell more only under the pointer or when chosen; pointing at a building with the mouse opens its mark from any distance. While an area is in focus the districts carry no marks.
- **Street names** lie on the ground along the real streets in the language of the map (`src/world/names.js`, data from `pipeline/names.py`, letters as distance fields): small light capitals with air between them. Seen at a slant they are drawn longer or taller by just as much as the view squeezes them, like the words painted on a road. A name appears only where it is seen whole; the zoom decides which streets are named.
- **Look.** Colours, glass and type are the variables at the top of `src/style.css`; frosted glass is off on phones, at the lowest quality and on computers that cannot keep up. Typefaces: Google Sans and Google Sans Flex, cut down by `pipeline/fonts.py` (SIL Open Font License); the signs in the 3D scene use Noto Sans Georgian.

## Live buses

The map reads vehicles from a small relay in `proxy/`, which asks TTC on behalf of all visitors together and keeps the access key out of the browser. It asks for 12 routes at a time, two requests at once and at most about 90 a minute, so each route comes round about every 30 seconds. It gives its own name (`gldani-buses-relay`), leaves TTC alone for 15 minutes after a refusal and twice as long after each further one, and says in its answer which firewall rule refused it. While it gives no answer, or when another time is chosen, the map shows no vehicles and says why. It never draws made-up ones.

The relay has two parts, because TTC refuses requests from Cloudflare (since 25 December 2026) and answers them from Tbilisi. `home.mjs` runs on a computer in Tbilisi and asks TTC with `worker.js`. `pipe.js` runs on Cloudflare, holds one connection from that computer, and hands its answers to the visitors. Nothing is asked while nobody has the map open, and there are no positions while the computer is off.

1. Get access to the vehicle feed from TTC. TTC publishes no developer terms, so ask them before a public launch.
2. Deploy the public part on Cloudflare Workers (free plan): `cd proxy && npx wrangler deploy && npx wrangler secret put HOME_KEY`, with a long random key
3. On the computer in Tbilisi (Node 22 or newer) copy `home.mjs`, `worker.js` and a `package.json` with `{ "type": "module" }` into one folder, add `settings.json` with `PIPE_URL` (`wss://gldani-buses.<you>.workers.dev/home`), `HOME_KEY` and `TTC_KEY`, readable only by you, and keep `node home.mjs` running. On an Ubuntu or Debian server `install.sh` does all of this: put it in one folder with `home.mjs`, `worker.js`, `gldani-buses.service` and `settings.json`, and run it as root; it starts nothing if TTC refuses the server. `node home.mjs check` asks TTC once, on any computer. TTC answers only requests from Georgia (checked from ten countries on 25 December 2026), so the server has to be there
4. Put the public address in `public/config.json`: `{ "transit": "https://gldani-buses.<you>.workers.dev" }`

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

The app lists every source with its licence under *District, Sources*. The main ones:

| Layer | Source | Licence |
|---|---|---|
| Buildings, streets, stops, routes, places | OpenStreetMap, 25 December 2026; places also Overture Maps | ODbL; CDLA |
| Route 323, not yet in OpenStreetMap | TTC, 25 December 2026 (`pipeline/ttc_routes.json`) | used with TTC's permission |
| Heights | OpenStreetMap floors; 3D-GloBFP | ODbL; CC BY 4.0 |
| Block series, architects | PhotoBuildings | CC BY-SA |
| Building years | Landsat and Sentinel-2 pictures year by year, documents where they exist | free, attribution |
| Trees and shrubs | Meta and WRI canopy height, 1 m | CC BY 4.0 |
| Terrain | ALOS AW3D30 © JAXA; NASADEM | free, attribution; public domain |
| Rain, soil | NOAA GHCN-Daily; ISRIC SoilGrids | public domain; CC BY 4.0 |
| Photos | KartaView, Mapillary, Wikimedia Commons | CC BY-SA 4.0, as stated on each |
| Weather, air | Open-Meteo, CAMS | CC BY 4.0, free for non-commercial use |

**What is measured and what is drawn by rule.** Every building card says where its height and year come from. Estimated floors are within one floor for 74 % of apartment blocks (leave-one-out test on 821 known ones). Blocks that OpenStreetMap marks only as a building were once taken for sheds; `BLOCKS` in `pipeline/models.py` lists them with floors told by residents or read from satellite pictures. A block's year is a range read from satellite pictures; within the range the order in the year slider is notional. The number of flats is an estimate. Loggia glazing, laundry, dishes, roof details, parked and moving cars, lamp posts between mapped ones and lit windows are drawn by rule, and tree species are assigned by rule; because the canopy model runs low, crowns are drawn 1 to 1.6 times taller by species. The buildings on the horizon outside the map are plain volumes without data. The files in `public/data` derive from OpenStreetMap and stay under the ODbL.

The lakes (`src/world/water.js`): the water lies still. From a low eye it mirrors the hills, blocks, trees and reeds, drawn a second time from below the surface into a small picture (`src/gfx/mirror.js`; not on low quality); from above it shows its own colour, dark blue-green for დიდი ტბა and olive for პატარა ტბა. A light breeze dulls it in patches, and only a wind above some 6 m/s raises ripples, short and low. How deep the lakes are near the shore is an assumption. The reed beds (`src/world/reeds.js`) stand where satellite pictures show them, widest on the south-western shores; their height and how close they grow are assumptions.

ფოშის ჩიხი (`src/lane/`) follows one photograph taken in the lane and, for its far end, a short film turned once around: a fence of golden and grey boards on its bank, a tin shed with a stove pipe, wire netting, a picket gate, a pole with a switch box and a meter, grey pickets with field stones at their foot, a thin layer of cement where cars turn, a low gate across the end, two ruts with grass between them, and fruit trees and hedges with every twig in place, in blossom at the end of March. Positions were worked out from the pictures, with the map as a guide, so they can be off by a metre or so. What they do not show, such as the hedge at the mouth and the far side of the shed, is a guess. The film also shows that the end of the lane lies level where the satellite heights fall away; `LOW` in `src/data.js` raises the ground there.

Sports pitches between the blocks (`src/sport/`, `pipeline/sport.py` writes `public/data/sport.json`): 98 courts and pitches, and eight grounds of other shapes such as a running loop and a skate park. Outlines and, where it is recorded, the kind of sport come from OpenStreetMap; seven that it does not have yet, or has in an older shape, were placed by eye from satellite pictures. The colour and kind of every surface was read one by one from satellite pictures of 2022 to 2026, which are not part of this repository. Hoops stand on basketball courts and where the map data names basketball. The look of the blue and red courts, the artificial grass on its concrete edge, the chain-link fences, goals, seats and floodlights follows three photographs of such places in Gldani; for a single pitch the height of its fence, its door, goals, seats and most floodlights are assumed. Lines and wire are drawn by the share of a pixel that they cover, so they look the same from every distance. Up close a pitch gets a finer shape, at most fourteen at a time and five on phones. Walkers, the bicycle and the people on the streets go round the fences or through the open door. Trees, posts and parked cars that the data had on a pitch are left out (`clear()` in `src/sport/place.js`).

Footbridges (`src/walkway/`): the bridge from the park over Khizanishvili Street, through the building with the courtyard and over Vekua Street, and eight more between and over the two avenues. Where they run and how wide they are comes from OpenStreetMap; the older scripts had skipped every way marked as a bridge. Deck, columns, thin railings, boards over the road and stairs follow openly licensed street photographs (Mapillary, KartaView) of the bridges at the two courtyard buildings. Heights, columns that no photograph shows, the stairs and colours of the smaller bridges, and the courtyard lying one storey up are assumed; the boards are left blank. A walker can go over all of them, `floor()` and `shut()` in `place.js` say what is underfoot and where a railing is, and the people on the streets take them instead of crossing the road below (`Walks.high()`). Trees, posts and parked cars in the way are left out. A viaduct for vehicles at the southern edge has no photograph and is not drawn.

Phones (`tier.lean` in `src/gfx/common.js`, sizes in `LEAN` in `src/gfx/engine.js`): a page on a phone may hold only a few hundred megabytes before the browser closes it. So a device with a touch screen gets smaller shadow and ground maps and the half-size pictures that `python3 pipeline/half.py` writes to `public/data/half/` (run it after changing one of the pictures it lists). Arrays and pictures are dropped from memory once the graphics card has them, wardrobes of people are fetched near them and let go again, and nothing large is loaded while fingers are on the map. If the browser closes the page all the same, `src/ui/guard.js` opens it one step of quality lower, and after three failures in a row it asks before it tries again.

Buildings with a shape of their own (`pipeline/models.py`, `src/world/own.js`): a few buildings are modelled one by one instead of by rule. The building over Vekua and Khizanishvili streets (`src/bridge/`) follows photographs of its painted front, passages and spiral ramp; the owl and the forest are drawn by code after the mural, not cut from a photo. No photograph of its side towards Khizanishvili street's south was at hand, so that side repeats the front unpainted. Building 28 is drawn as two bare, unfinished storeys as described by a resident; which bays are walled up is a guess. The mall by Akhmeteli metro with the restaurant annex and the electronics store beside it, the stone restaurant, the petrol station, the shops, the white tower and the round glass corner north of it (`src/mall/`) follow street photographs (KartaView) for shapes and heights and OpenStreetMap for the plans; the backs, which no photograph shows, are assumed, and names are plain lettering without logos. The sandstone building with the cut corner at the metro (`src/mall/mega.js`) is measured on a photograph of its corner and the two walls beside it, with its yellow name and jacket drawn by code; its walls towards the mall are assumed, and the exchange board shows no rates. After a change run `python3 pipeline/own.py`, then `streets.py`, `traffic.py` and `node pipeline/parked.mjs`. The Public Service Hall (`src/hall/`) was measured on two photographs whose cameras were worked out first, and on the length of its shadow in a satellite picture; its south and west sides are assumed. `src/hall/place.js` also holds the ground around it and the bus parking next to it. Vehicles that the live feed reports as standing there are drawn in the free bay nearest to their report, because the feed gives the same spot for all of them.

To refresh the data: `pip install -r pipeline/requirements.txt`, then in `pipeline/` run `fetch.py`, `terrain.py`, `greenness.py`, `build.py`, `streets.py`, `traffic.py`, `context.py`, `winter.py`, `hydro.py` and `enrich.py` (which also writes the ground layers through `layers.py`). `solver.py` runs the water tests.

Seasons (`src/world/season.js`): trees, grass and the ground follow the date on the map. Plum, peach and cherry flower from the second half of March, leaves come out through April, colours peak in early November and branches are bare by December. The season buttons go to a typical day of that season. The dates are typical ones for Tbilisi, not a forecast, and which trees flower is by rule, not surveyed.

Falling leaves (`src/world/leaves.js`, `src/world/breeze.js`): from October into December leaves let go in the gusts, swing, spin or spiral down with the wind of the weather, land, and are swept along by the next strong gust. Rain and snow keep them down. The gusts are worked out once as running sums, so the path of every leaf is a function of the time and the graphics card does all the work.

Traffic (`src/traffic/`): private cars, vans and lorries drive on the real lanes and junctions of OpenStreetMap, keep their distance, stop at the signals drawn on the map, give way, change lanes and stop behind real buses. **They are made up**, to bring the streets to life: how many there are at an hour is a choice (`busy()` in `flow.js`), not a count, and the settings have a switch for them. Buses and minibuses are never made up. `net.js` turns `ways.bin.gz` (from `pipeline/traffic.py`) into lanes, `flow.js` moves the cars, `traffic.js` draws them at three levels of detail with lamps, indicators and rolling wheels. The bodies are our own (`src/cars/`) and carry no maker's marks. After a change of streets run `traffic.py` and then `node pipeline/parked.mjs`, which takes parked cars off the lanes.

People on the streets (`src/crowd/`): they walk along pavements, footways and yards, wait at crossings, stops and entrances, sit on benches, talk, run on the pitches, and open umbrellas in the rain. **They are made up**, like the cars: how many there are at an hour is a choice (`lively()` in `town.js`), not a count, and the settings have a switch for them. `pipeline/walks.py` turns the streets, paths and gaps between buildings into a network that keeps clear of walls, parked cars and trees (run it after `traffic.py` and `parked.mjs`); `town.js` moves the people on it. The 21 bodies, ten in winter clothes and eleven in summer clothes, come from MakeHuman community parts (`pipeline/crowd.py`), and their movements are recordings from the Carnegie Mellon motion capture database (`pipeline/motion.py`). The bodies are fetched only when somebody looks from near enough to see them.

Shade in the manner of architectural models: thin haze takes a third of the sun's beam and gives it back from the whole sky (`veil()` in `src/gfx/sky.js`), so shadows stay open and each side of a block has its own tone. The sky then fades wherever less of it is seen: in courtyards (a map of the sky's share, 2 m), towards inner corners and the foot of a wall (worked out per wall, `src/world/nooks.js`), and under balconies, eaves and between small things (from the depth of the picture, at half size, `src/gfx/post.js`). `CLAY=1 node tests/shot.mjs …` paints everything white to judge the light alone.

Light between the buildings (`src/gfx/bounce.js`): once per change of sun or weather, on a 4 m grid, the app works out how much sky each place sees and from which side, and what the sunlit ground and walls throw back; a frame only reads the result. At night every street lamp, entrance lamp and shop window lights its own surroundings, with the shadows of the buildings. Which entrances and houses have a lamp is by rule, not surveyed. Under broken clouds the shadows of clouds drift over the district; where exactly they lie is not measured.

Rendering a picture (`src/path/`, the camera button, absent on phones): the person chooses a view and starts the render; light is then followed ray by ray (path tracing) from every pixel off walls, ground, trees and cars to the sky, the sun, the lamps and the lit windows, and the picture settles from the mean of 256 passes. It can be saved as a PNG, as large as the screen or in 4K (3840 pixels on the longer side). `studio.js` runs it: the map stands still, a first look at the whole shows what is coming and sets the exposure, then a large picture is worked on tile by tile, so that it needs little more graphics memory than a small one. Nothing of it is fetched until the first render; a worker then puts some 790,000 simple shapes (`scene.js`) into a tree of boxes (`bvh.js`), about 66 MB. `shaders.js` holds the tracing itself and rewrites the text of the app's own materials so that they take their light from it: whoever renames `around()`, `soft()`, `shade()` or `foliage()`, or changes the lines it looks for, will hear of it from `tests/path.test.js`. Balconies, cars and crowns are simplified in reflections; people, animals and moving cars shade only what lies close to them.

From 15 December to 31 January Christmas lights are up (`src/world/festive.js`): an angel with a trumpet on every second tall pole of the main street (Khizanishvili and Vekua streets, its two one-way sides between the microdistricts), shaped after the real decoration, and strings of lamps on about one balcony in sixteen. Which poles and which balconies is by rule, not surveyed.

Shop fronts (`src/shops/`) stand only where the map has a shop, pharmacy, café, bank or similar, on the nearest outer wall of its building. A sign carries the place's own name from OpenStreetMap in one plain lettering, or only the trade where no name is mapped; no trade marks are drawn. Look, goods and colours follow the trade, not the real shop. Lights and shutters follow the opening hours where they are known and the usual hours of the trade otherwise.

Bus stops (`src/stops/`) have a shelter and an arrivals board only where one is recorded; the rest are a pole with a sign. The board shows minutes only from the live feed and only for the present time; without them it lists the routes that call there.

Close to the ground in the shade the picture opens up and loses the blue tint of the sky, as eyes do (`src/world/eye.js`).

At the mouth of ფოშის ჩიხი stands its wooden name post (`src/world/sign.js`), shaped after the real one: a square timber with a cross-beam, and a board on two ropes with the name carved in and painted red.

The garden behind the wooden house is in `src/yard/`: `place.js` says what stands where and when the fire burns (dry evenings, about 19:30 to 22:30), `form.js` makes the shapes, `yard.js` draws them. Its bulbs and the fire are two lights that every material knows (`nearLight()` in `src/gfx/common.js`), and the cherry is grown limb by limb by `src/lane/plants.js`, whose twigs carry buds, blossom or leaves by the season.

Four dogs live on the lawn beside block 49. `node pipeline/dogs.mjs` shapes them from the measurements in `src/dogs/form.js` and writes `public/data/dogs.bin.gz` (36,000 to 60,000 triangles each); run it after any change there. How they move is worked out live: planted feet and leg joints in `body.js`, what they feel like doing in `mind.js`. They bark between 22:00 and 06:00 only, once every few minutes. The barks are recordings by Joseph Sardin (BigSoundBank, CC0).

Two figures spend their day at the wooden house at the end of the lane. They follow the clock and the weather of the map: coffee on the deck, reading, chopping wood, planing a board, watering, dinner in the yard, television in the evening, bed at 23:00; in rain, frost or darkness they stay in. They are drawn figures and show nobody in particular. `pipeline/people.py` builds their meshes from MakeHuman community parts (CC0) and grows the curls; `src/people/life.js` holds the timetable, `moves.js` what each doing looks like, `walk.js` the footsteps on lawn, steps and stair.

Five cats live around the wooden house and along the lane. `node pipeline/cats.mjs` shapes them from `src/cats/form.js` (one mesh, five coats) into `public/data/cats.bin.gz`; run it after any change there. `place.js` maps where a cat can go: lawn, lane, deck, the room, and the things it can climb. `mind.js` decides what each of them does (nap, eat, dig and cover, play with the ball of wool, chase, wash one another, wait at the door; only one of the five picks quarrels and makes the angry sounds), `body.js` turns that into steps, leaps and curled sleep, and `coat.js` draws fur that opens up close by. A tap shows a cat's name. Their voices are recordings by Joseph Sardin (BigSoundBank, CC0), cut together in `public/data/cats.mp3`; `sound.js` lists the pieces and lets them be heard within 24 m of the camera.

One can walk the streets or ride a bicycle through them (`src/bike/`). `form.js` shapes the bicycle in code, `pose.js` seats the rider on it: hands on the grips, a finger on each brake, feet on the pedals; `ride.js` holds how it rolls: five gears, a sprint with Shift, coasting, brakes, hills, and a lean that follows the bend. `solid.js` lists what one cannot ride through (walls, railings, trunks, parked and passing cars, people on foot), and `sound.js` makes tyres, wind, chain and bell without recordings. The rider's body, gloves and clothes come from `pipeline/rider.py` (MakeHuman assets, CC0; same call as `people.py`): a jacket in cold weather, a T-shirt in warm weather. Bicycle and rider load only when somebody goes down to the street with it. A small square map (`src/ui/minimap.js`) goes along on the screen: the way ahead is always up, an arrow shows the rider and a beam where the rider looks, a letter on the rim shows north, and it widens with the speed. It is painted from the same streets, houses and water in sheets that are kept while riding; its edges blur and melt into the picture.

## Construction watch

Every Monday a GitHub Action (`.github/workflows/watch.yml`) looks for new building sites and writes `watch.json` to the branch `data`; `main` and the site stay untouched. `pipeline/watch/watch.py` reads three open sources:

- **Sentinel-2 pictures**: ground opened since the same weeks of the two years before. In a test on past dates it found 11 of the 15 sites that had started in 2023 and 2024. A find is a change on the ground, not proof of a building; it is `new` at first and `lasting` when it is still there 45 days later.
- **OpenStreetMap**: buildings and plots marked as planned or under construction, and their changes from week to week.
- **matsne.gov.ge**: a new version of Tbilisi's general land use plan.

Each find carries the zone of the plan (`zone`, `k2`, `blocks_allowed`) and the known project it belongs to (`known`). `base.json` holds what the finds are compared with; `base.py` rebuilds it.
