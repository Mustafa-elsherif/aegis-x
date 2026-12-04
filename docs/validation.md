# Physics validation

Each hazard model is checked against published worked examples or published tables with the same inputs. The tests in `backend/tests/physics/` assert every row. Target: agreement within 10 %, or within the rounding of a published table.

| Model | Reference | Quantity | Published | Computed | Difference |
|---|---|---|---|---|---|
| Pool fire | TNO Yellow Book CPR 14E (2005), §6.6.3, pp. 6.105-6.110 (benzene, D = 42.4 m, wind 5 m/s) | Flame length / diameter | 1.1019 | 1.1019 | < 0.1 % |
| Pool fire | same | Flame tilt | 50.83° | 50.83° | < 0.1 % |
| Pool fire | same | Maximum view factor at 100 m | 0.0964 | 0.0966 | +0.3 % |
| Pool fire | same | Transmissivity | 0.715 (Hottel charts) | 0.706 (Bagster correlation) | -1.3 % |
| Pool fire | same | Heat flux at 100 m | 4.58 kW/m² | 4.50 kW/m² | -1.8 % |
| Explosion | US EPA OCA Guidance (2009), Example 16 (50,000 lb propane, 10 % yield) | Distance to 1 psi | 0.30 mi (0.297 by Eq. C-2) | 0.318 mi | +7 % |
| Explosion | US EPA OCA Reference Table 13, propane | Distance to 1 psi at 10,000 / 100,000 / 1,000,000 lb | 0.2 / 0.4 / 0.8 mi | 0.19 / 0.40 / 0.86 mi | within table rounding |
| Explosion | DDESB TP-20 (2018) Kingery-Bulmash fit | Scaled distance for 1 psi | 17 m/kg^(1/3) (EPA constant) | 18.2 m/kg^(1/3) | +7 % |
| Fireball | US EPA OCA Reference Table 30, propane | Second-degree-burn distance at 1,000 / 10,000 / 50,000 / 200,000 lb | 0.05 / 0.1 / 0.3 / 0.5 mi | 0.05 / 0.14 / 0.30 / 0.53 mi | within table rounding |
| Fireball | same | Duration | 3.5 / 7.5 / 12.7 / 17.4 s | same to 0.1 s | < 1 % |
| Fireball | TNO Yellow Book §6.6.5 (road tanker, 200 m) | View factor | 0.09856 | 0.0986 | < 1 % |
| Fireball | same | Heat flux at 200 m | 20.4 kW/m² | 18.6 kW/m² (Bagster transmissivity 0.670 instead of 0.734 from charts) | -8.6 % |
| Jet fire | TNO Yellow Book §6.6.2 | Radiated fraction at 915.6 m/s | 0.12091 | 0.1209 | < 0.1 % |
| Gas plume | Turner (1970), Problem 1 | Ground-level concentration | 1.1e-5 g/m³ | 1.105e-5 g/m³ | +0.4 % |
| Gas plume | Turner (1970), Problem 2 | Centreline concentration, source 60 m high | 3.3e-5 g/m³ | 3.31e-5 g/m³ | +0.4 % |
| Gas plume | Turner (1970), Problem 3 | 50 m off the centreline | 1.3e-5 g/m³ | 1.26e-5 g/m³ | -2.9 % |
| Traffic | FHWA PL-18-003 (2017), Figures 2 and 4 | Base lane capacity | 2,400 / 2,200 / 2,000 pc/h/ln | same | exact |

Limits that are stated in every result:
- The jet-fire distances use a point-source model with the Yellow Book radiated fraction. This combination is not a published jet-fire method, so only the radiated fraction is validated.
- The smoke model uses a soot yield measured for kerosene-like spray fires (NIST NISTIR 7013) and the US EPA 24-hour PM2.5 categories as contours. No end-to-end published example was found; the plume-rise and dispersion parts are validated separately above and in the Yellow Book equations.
- Diesel uses kerosene burning-rate parameters because the Yellow Book table lists no diesel entry.
- All models are screening estimates. They do not replace an on-site assessment.
