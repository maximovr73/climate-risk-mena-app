# Climate Risk Intelligence (MENA)
Heat and water stress screening for farm plots. A static page: `index.html` (everything else is tests).

## Data sources (loaded by the browser, no keys)
| What | Source | Notes |
|---|---|---|
| Climate history 1981–last year, daily | NASA POWER (public domain) | main source, grid cell about 50 km |
| History 1975–1980 + cross-check | Open-Meteo ERA5 archive | optional, may be rate-limited; free tier is non-commercial |
| Projection to 2050 | Open-Meteo Climate API, CMIP6 model MRI_AGCM3_2_S | optional, one high-resolution model, not an ensemble |
| Elevation | Open-Meteo elevation | optional |
| Place search | OpenStreetMap Nominatim | |
| Nearby fields | OpenStreetMap via Overpass mirrors | incomplete, public servers are often busy |
| Imagery | Esri World Imagery, NASA Blue Marble | |
| Plot numbers | your own ArcGIS layer, or imported GeoJSON | no open cadastre API for the whole region exists |

ET0 is computed with FAO Hargreaves-Samani from POWER temperatures. Forecast = Theil-Sen trend of hot days (Mann-Kendall significance), plus CMIP6 when available.

Check the Open-Meteo, Esri, NASA and OSM terms before commercial use. The model is not validated against loss records. A 1982–2023 check on FAOSTAT wheat yields (10 countries) found no link to annual hot days; Oct–Mar rainfall explains yields in rainfed North Africa (Spearman 0.46–0.72), so v2.5+ adds a drought term (wheat strength 50 since v2.8 (observed 27–106 on FAOSTAT yields with CHIRPS/POWER rain; was 36)). Irrigated plots skip it (v2.7).

## Publish
Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## Test
`npm install && npm test` (unit tests, end-to-end page tests with a mocked network, map layer test).


## Build
Sources: `body.html`, `style.css`, `data.js`, `core.js`, `ui.js`. `python3 build.py` assembles `index.html` (do not edit it by hand). Then `npm test`.

v2.9 adds a 'region-wide drought' row (driest Oct–Mar season in the record, its loss and the multiple of AAL) to the dashboard and report: plots in the same region lose together, so portfolio diversification inside a region does not remove it. Irrigated plots skip it.

v3.0: portfolio. The button "Add to portfolio" stores the assessed plot (its yearly loss series). The Portfolio block sums revenue-weighted losses over the years all plots share and shows AAL, 1-in-10, worst year and the region-wide drought year (the year with the largest revenue-weighted drought term). Plots in the same ~50 km climate cell share weather, so diversification is overstated for neighbours. The portfolio lives in the page only (cleared on reload).

v3.1: after importing a GeoJSON registry a button assesses up to 25 imported plots into the portfolio in one go (sequential POWER requests; plots without real climate data are skipped; all use the crop, price, water supply and scenario currently set).

v3.2: the Portfolio block has CSV export (plots, summary metrics, yearly portfolio loss) and a printable portfolio report (summary, plots, yearly chart, limits).
