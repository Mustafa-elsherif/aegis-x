# Physics validation

Each hazard model is checked against published worked examples with the same inputs. The tests in `backend/tests/physics/` assert every row below; the target is agreement within 10 %.

| Model | Reference example | Quantity | Published | Computed | Error |
|---|---|---|---|---|---|
| Pool fire | TNO Yellow Book CPR 14E (2005), §6.6.3, pp. 6.105-6.110 (benzene, D = 42.4 m, wind 5 m/s, 100 m) | Flame length / diameter | 1.102 | 1.10 (test, rel. 1 %) | < 1 % |
| Pool fire | same | Flame tilt | 50.83° | within 1 % (test) | < 1 % |
| Pool fire | same | Maximum view factor | 0.0964 | 0.0966 | 0.3 % |
| Pool fire | same | Atmospheric transmissivity | 0.715 (Hottel charts) | 0.706 (Bagster correlation) | 1.3 % |
| Pool fire | same | Heat flux at 100 m | 4.58 kW/m² | within 10 % (test) | see test |

Method notes:
- The view factor is integrated numerically over a sheared (tilted) cylinder, as in the ALOHA technical documentation; it matches the closed-form vertical-cylinder value (0.066 against 0.064 for the same dimensions).
- Diesel uses kerosene burning-rate parameters because the Yellow Book table lists no diesel entry; results say so.
