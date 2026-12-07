# AEGIS X v1.0.0

First complete release. Eleven agents turn the first raw reports of a fire, explosion or
chemical release into a checked Incident Action Plan on a city digital twin, with every number
traced to the tool that produced it.

## Highlights

- **Multi-agent pipeline (LangGraph + Gemini).** Intake, vision and context run in parallel, then
  hazard, exposure, medical, what-if, planner and comms. Three Guardian gates send a stage back
  when a number cannot be traced to a tool.
- **Physics, not guesses.** Pool fire, fireball, jet fire, TNT-equivalent blast, Gaussian plume
  and puff with AEGL thresholds, using live weather from Open-Meteo.
- **City digital twins** built from OpenStreetMap and WorldPop on H3: Greater Cairo, five
  documented incidents, and a twin for any point you choose.
- **Vision.** A YOLO11n fire and smoke detector trained with Ultralytics on PyTorch from the
  D-Fire dataset on Hugging Face, exported to ONNX (mAP50 0.759, precision 0.774, recall 0.692).
- **Voice.** Spoken reports are transcribed word for word in the language spoken.
- **Ask AEGIS.** Questions about the live incident are answered in Arabic, English, French,
  German and Italian, with sources. With no Gemini key, an offline fallback still answers in
  the language asked.
- **Incident Action Plan PDF** in the reader's language, with Arabic shown right to left.
- **Map-first console** in five languages, with right-to-left Arabic and Arabic-Indic digits. It
  includes an agent trace, a replay of the Al-Warraq tanker fire (Giza, 2026) and an
  evaluation page.

## Run it

```bash
docker build -t aegis-x .
docker run -p 10000:10000 -e GEMINI_API_KEY=your-key aegis-x
```

Open http://localhost:10000. A Gemini key is optional: without one, the replay, the plan and
the offline chat all still work. The single container serves the interface and the API on one
port, and stays under 512 MB of memory.

Full list of changes: [CHANGELOG.md](https://github.com/Mustafa-elsherif/aegis-x/blob/main/CHANGELOG.md).
