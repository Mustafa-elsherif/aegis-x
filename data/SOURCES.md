# Data sources

| Artifact | Source | Licence | Notes |
|---|---|---|---|
| `twin/cairo/nodes.parquet`, `edges.parquet` | OpenStreetMap via Overpass API (OSMnx) | ODbL 1.0, © OpenStreetMap contributors | Arterial roads only (motorway to tertiary and links). Lanes are tagged on about 7% of segments and speed limits on about 7%; elsewhere values are imputed by road class and labelled. |
| `twin/cairo/facilities.parquet` | OpenStreetMap (amenity=hospital, healthcare=hospital, amenity=fire_station, emergency=ambulance_station) | ODbL 1.0 | Deduplicated by name and distance. OSM has few ambulance points in Cairo. |
| `twin/cairo/population_h3r9.parquet` | WorldPop 2025 constrained (R2025A) and WorldPop 2020 unconstrained UN-adjusted, 100 m | CC BY 4.0 | Summed per H3 resolution 9 cell; shown as a range. |
| `incidents/*.yaml` | Public news reports and official statements, cited per line | Facts only, each linked to its source | No personal data. |

Build: `make build-twin`. The manifest in each twin folder records download times and URLs.
