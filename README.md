# Climate Risk Intelligence (MENA)
Heat and water stress screening for farm plots. One static file: `index.html`.

## Live data (loaded by the browser, no keys)
- Open-Meteo Historical API (ERA5), 30 years
- Open-Meteo Elevation API (Copernicus DEM)
- Esri World Imagery tiles
- NASA Blue Marble and Natural Earth coastline (embedded overview)

Check the Open-Meteo and Esri terms before commercial use. The model is not validated against loss records.

## Publish
Settings → Pages → Deploy from a branch → `main`, `/ (root)`.

## Test
`npm install && npm test`
