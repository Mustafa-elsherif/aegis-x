# Data sources

| Artifact | Source | Licence | Notes |
|---|---|---|---|
| `twin/cairo/nodes.parquet`, `edges.parquet` | OpenStreetMap via Overpass API (OSMnx) | ODbL 1.0, © OpenStreetMap contributors | Arterial roads only (motorway to tertiary and links). Lanes are tagged on about 7% of segments and speed limits on about 7%; elsewhere values are imputed by road class and labelled. |
| `twin/cairo/facilities.parquet` | OpenStreetMap (amenity=hospital, healthcare=hospital, amenity=fire_station, emergency=ambulance_station) | ODbL 1.0 | Deduplicated by name and distance. OSM has few ambulance points in Cairo. |
| `twin/cairo/population_h3r9.parquet` | WorldPop 2025 constrained (R2025A) and WorldPop 2020 unconstrained UN-adjusted, 100 m | CC BY 4.0 | Summed per H3 resolution 9 cell; shown as a range. |
| `models/dfire.onnx`, `models/dfire.json` | YOLO11n (Ultralytics, AGPL-3.0) trained on the D-Fire dataset: de Venâncio, P. V. A. B., Lisboa, A. C., Barbosa, A. V. (2022), "An automatic fire detection system based on deep convolutional neural networks for low-power, resource-constrained devices", Neural Computing and Applications | Dataset terms of its authors | Metrics on the D-Fire test split are in `dfire.json`. |
| `fonts/ReadexPro-*.ttf` (PDF), Alexandria, IBM Plex Sans, IBM Plex Sans Arabic and IBM Plex Mono (web) | Google Fonts | SIL Open Font License 1.1 (`fonts/OFL.txt`, `frontend/public/licences/`) | |
| `frontend/src/assets/cairo-plate.json` | The Cairo twin above, and the water body mask of the Copernicus GLO-30 elevation model | ODbL 1.0 and CC BY 4.0 as above. Water: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved | Built by `backend/scripts/city_plate.py`. Generalised for display: river banks are accurate to about 30 m and never enter a calculation. |
| `frontend/src/assets/exercise.json` | One offline run of this engine on a fictional report | ODbL 1.0 for the streets | Built by `backend/scripts/exercise_plate.py` with fallback weather. |
| `frontend/public/photos/*.jpg` | Wikimedia Commons | See [`CREDITS.md`](../CREDITS.md) | |
| Weather at run time | Open-Meteo forecast API | CC BY 4.0 | Fetched per run; the run records the values it used. |
| Base map tiles | OpenFreeMap (OpenStreetMap data) | ODbL 1.0, © OpenStreetMap contributors | Loaded on request in the browser with MapLibre GL. |
| `incidents/*.yaml` | Public news reports and official statements, cited per line | Facts only, each linked to its source | No personal data. |

Build: `make build-twin`. The manifest in each twin folder records download times and URLs.
