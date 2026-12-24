import { useEffect, useRef, useState } from "react";
import { Camera, Frames } from "./Frames";
import { Dictate } from "./Dictate";
import { type PhotoUpload, transcribeVoice, uploadPhoto, type Detection } from "./api";
import { toWav } from "./wav";
import { bridgeCorrection, disputed, post, type Draft, type Edit } from "./report";
import type { Lang } from "./i18n";
import type { Translate } from "./words";

function Findings({ detections, t }: { detections: Detection[]; t: Translate }) {
  return (
    <div className="ax-answer" role="status">
      <strong>YOLO11n · D-Fire · ONNX Runtime</strong>
      {detections.length === 0 && <p>{t("?")}</p>}
      {detections.map((det, i) => (
        <div key={i} className="ax-history">
          <span>{t(det.label)}</span>
          <bdi>{Math.round(det.confidence * 100)}%</bdi>
        </div>
      ))}
    </div>
  );
}
export function Sample({
  t,
  detections,
  done,
}: {
  t: Translate;
  detections?: Detection[];
  done: (d: Detection[]) => void;
}) {
  const [busy, wait] = useState(false),
    [err, fail] = useState(false);
  return (
    <div className="ax-stack">
      <div className="ax-photo">
        <img src="/samples/fire-sample.jpg" alt="D-Fire AoF07726" />
        {detections?.map(({ box: [x, y, a, b] }, i) => (
          <span
            key={i}
            style={{
              left: x * 100 + "%",
              top: y * 100 + "%",
              width: (a - x) * 100 + "%",
              height: (b - y) * 100 + "%",
            }}
          />
        ))}
      </div>
      <small>AoF07726 · D-Fire · CC0 · {t("caveat")}</small>
      {detections ? (
        <Findings detections={detections} t={t} />
      ) : (
        <button
          className="primary"
          disabled={busy}
          onClick={() => {
            wait(true);
            fail(false);
            post<{ detections: Detection[] }>("practice/sample", {})
              .then((r) => done(r.detections))
              .catch(() => fail(true))
              .finally(() => wait(false));
          }}
        >
          {busy ? "…" : t("detect")}
        </button>
      )}
      {err && <p role="alert">{t("unavailable")}</p>}
    </div>
  );
}

type Inputs = { request?: () => void; t: Translate; lang: Lang; d: Draft; change: Edit };
type Result = {
  source: string | null;
  built: string;
  rows: {
    name: string;
    ar: string;
    lat: number;
    lon: number;
    id: string;
    distance: number;
    road: number | null;
  }[];
};
export function Directory({ request, t, lang, d, change, operator }: Inputs & { operator: boolean }) {
  const [lat, setLat] = useState(String(d.coordinates?.lat ?? "")),
    [lon, setLon] = useState(String(d.coordinates?.lon ?? ""));
  const [drag, move] = useState<[number, number]>();
  const [byRoad, sort] = useState(false);
  const [kind, select] = useState("ambulance_station");
  const [data, set] = useState<Result>();
  const [msg, note] = useState("");
  const [accuracy, measure] = useState<number>();
  const generation = useRef(0);
  function invalidate() {
    generation.current++;
    set(undefined);
    note("");
    measure(undefined);
  }
  useEffect(
    () => () => {
      generation.current++;
    },
    [],
  );
  const x = Number(lat),
    y = Number(lon);
  const valid = !!lat.trim() && !!lon.trim() && Math.abs(x) <= 90 && Math.abs(y) <= 180 && !disputed(d);
  function lookup() {
    if (!valid) return;
    const id = ++generation.current;
    move(undefined);
    set(undefined);
    note("…");
    change({ coordinates: { lat: x, lon: y, accuracy } });
    request?.();
    post<Result>("directory", { lat: x, lon: y, category: kind, network: operator })
      .then((result) => {
        if (id === generation.current) {
          set(result);
          note(result.rows.length ? "" : t("none"));
        }
      })
      .catch(() => {
        if (id === generation.current) note(t("unavailable"));
      });
  }
  const rows = [...(data?.rows ?? [])];
  if (byRoad && operator)
    rows.sort(
      (a, b) =>
        (a.road ?? Infinity) - (b.road ?? Infinity) || a.distance - b.distance || a.id.localeCompare(b.id),
    );
  function position(e: React.PointerEvent<SVGSVGElement>): [number, number] {
    const matrix = e.currentTarget.getScreenCTM();
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix?.inverse());
    return [Math.min(390, Math.max(10, point.x)), Math.min(250, Math.max(10, point.y))];
  }
  const range = Math.max(0.001, ...rows.flatMap((r) => [Math.abs(r.lat - x), Math.abs(r.lon - y)]));
  return (
    <div className="ax-stack">
      <p>
        {t("place")} · {d.landmark}
      </p>
      {disputed(d) ? (
        <p>{t("conflict")}</p>
      ) : (
        <>
          {!d.remote && (
            <button
              onClick={() => {
                invalidate();
                const id = generation.current;
                if (!navigator.geolocation) {
                  note(t("unavailable"));
                  return;
                }
                navigator.geolocation.getCurrentPosition(
                  ({ coords }) => {
                    if (generation.current === id) {
                      setLat(coords.latitude.toFixed(5));
                      setLon(coords.longitude.toFixed(5));
                      measure(coords.accuracy);
                    }
                  },
                  () => {
                    if (id === generation.current) note(t("unavailable"));
                  },
                  { timeout: 6000 },
                );
              }}
            >
              {t("gps")}
            </button>
          )}
          <div className="ax-accounts" dir="ltr">
            <label>
              {t("lat")}
              <input
                inputMode="decimal"
                value={lat}
                onChange={(e) => {
                  invalidate();
                  setLat(e.target.value);
                }}
              />
            </label>
            <label>
              {t("lon")}
              <input
                inputMode="decimal"
                value={lon}
                onChange={(e) => {
                  invalidate();
                  setLon(e.target.value);
                }}
              />
            </label>
          </div>
          {accuracy !== undefined && <p>GPS ± {Math.round(accuracy)} m</p>}
          <select
            aria-label={t("directory")}
            value={kind}
            onChange={(e) => {
              invalidate();
              select(e.target.value);
            }}
          >
            <option value="ambulance_station">{t("ambulance")}</option>
            <option value="fire_station">{t("fireService")}</option>
            <option value="hospital">{t("hospital")}</option>
            <option value="police">{t("police")}</option>
          </select>
          <small>
            {t("lookupNotice")} · {t("distance")}
          </small>
          <button className="primary" disabled={!valid} onClick={lookup}>
            {t("lookup")}
          </button>
          <p role="status">{msg}</p>
          {data?.source && (
            <>
              <small>
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                  © OpenStreetMap contributors
                </a>{" "}
                · {data.built.slice(0, 10)}
              </small>
              {rows.length > 0 && (
                <>
                  {operator && (
                    <div className="ax-row">
                      <button onClick={() => sort(false)} aria-pressed={!byRoad}>
                        {t("distance")}
                      </button>
                      <button onClick={() => sort(true)} aria-pressed={byRoad}>
                        {t("path")}
                      </button>
                    </div>
                  )}
                  <small>{t("adjust")}</small>
                  <svg
                    className="ax-graph"
                    viewBox="0 0 400 260"
                    role="img"
                    aria-label={t("directory")}
                    style={{ touchAction: "none", cursor: "crosshair" }}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      move(position(e));
                    }}
                    onPointerMove={(e) => {
                      if (drag) move(position(e));
                    }}
                    onPointerCancel={() => move(undefined)}
                    onPointerUp={(e) => {
                      if (!drag) return;
                      const [a, b] = position(e);
                      move(undefined);
                      const latitude = x + ((130 - b) * range) / 110;
                      const longitude = y + ((a - 200) * range) / (110 * Math.cos((x * Math.PI) / 180));
                      if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return;
                      invalidate();
                      setLat(latitude.toFixed(5));
                      setLon(longitude.toFixed(5));
                      note(t("adjust"));
                    }}
                  >
                    <path d="M200 0V260M0 130H400" stroke="var(--stroke)" />
                    <text x="200" y="22">
                      N
                    </text>
                    <circle cx={drag?.[0] ?? 200} cy={drag?.[1] ?? 130} r="8" fill="var(--plate)" stroke="var(--plate-ink)" />
                    {rows.map((r, i) => (
                      <text
                        key={r.id}
                        x={200 + (((r.lon - y) * 110) / range) * Math.cos((x * Math.PI) / 180)}
                        y={130 - ((r.lat - x) * 110) / range}
                      >
                        {i + 1}
                      </text>
                    ))}
                  </svg>
                </>
              )}
              {rows.map((r, i) => (
                <p key={r.id}>
                  {i + 1} · {(lang === "ar" && r.ar) || r.name || r.id} · <bdi>{r.distance} m</bdi>
                  {operator && (
                    <span>
                      {" "}
                      · {t("path")} <bdi>{r.road ? r.road + " m" : "—"}</bdi>
                    </span>
                  )}
                </p>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}

export function Media({
  kind,
  lang,
  attach,
  plainText,
  request,
  t,
  d,
  change,
  close,
}: Inputs & {
  kind: "photo" | "voice";
  close: () => void;
  plainText?: boolean;
  attach?: (data: PhotoUpload, file: File) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const [ready, show] = useState(false);
  const [det, set] = useState<Detection[]>();
  const [msg, note] = useState("");
  const [audio, save] = useState<Blob>();
  const [url, link] = useState("");
  const [text, edit] = useState("");
  const [active, record] = useState(false);
  const [secs, tick] = useState(0);
  const [captured, stamp] = useState(""),
    [version, advance] = useState(0);
  const [device, onDevice] = useState(false);
  const [upload, retain] = useState<{ data: PhotoUpload; file: File }>();
  const [pending, wait] = useState(false);
  const proposed = plainText ? undefined : bridgeCorrection(text);
  const kept = useRef<string>("");
  useEffect(
    () => () => {
      if (upload?.data.id && kept.current !== upload.data.id)
        void fetch("/api/v1/photos/" + upload.data.id, { method: "DELETE" }).catch(() => {});
    },
    [upload],
  );
  const current = useRef(0);
  useEffect(
    () => () => {
      current.current++;
      const r = rec.current;
      if (r) {
        r.onstop = null;
        if (r.state !== "inactive") r.stop();
        r.stream.getTracks().forEach((tr) => tr.stop());
      }
    },
    [],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => {
    const stop = () => {
      if (document.hidden && rec.current?.state === "recording") rec.current.stop();
    };
    document.addEventListener("visibilitychange", stop);
    return () => document.removeEventListener("visibilitychange", stop);
  }, []);
  useEffect(() => {
    if (active) {
      const id = setInterval(() => tick((s) => s + 1), 1000);
      return () => clearInterval(id);
    }
  }, [active]);
  useEffect(() => {
    if (secs >= 60 && rec.current?.state === "recording") rec.current.stop();
  }, [secs]);
  const fail = () => note(t("unavailable"));
  async function start() {
    const id = ++current.current;
    note("");
    save(undefined);
    link("");
    tick(0);
    edit("");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (id !== current.current || document.hidden) {
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }
    try {
      const r = new MediaRecorder(stream);
      rec.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        record(false);
        const blob = new Blob(chunks, { type: r.mimeType });
        save(blob);
        link(URL.createObjectURL(blob));
      };
      r.start();
      record(true);
    } catch {
      stream.getTracks().forEach((tr) => tr.stop());
      fail();
    }
  }
  async function load(file: File) {
    const id = ++current.current;
    set(undefined);
    show(false);
    advance((v) => v + 1);
    stamp("");
    retain(undefined);
    wait(false);
    note("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8000000) throw Error();
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const c = canvas.current;
    if (!c || id !== current.current || img.width * img.height > 24000000) {
      img.close();
      throw Error();
    }
    const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
    c.width = img.width * scale;
    c.height = img.height * scale;
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    show(true);
  }
  return (
    <div className="ax-stack">
      {kind === "photo" ? (
        <>
          <p>{t("note")}</p>
          <Camera
            t={t}
            capture={(video) => {
              const c = canvas.current!;
              const scale = Math.min(1, 1400 / Math.max(video.videoWidth, video.videoHeight));
              c.width = video.videoWidth * scale;
              c.height = video.videoHeight * scale;
              c.getContext("2d")!.drawImage(video, 0, 0, c.width, c.height);
              current.current++;
              stamp(new Date().toISOString());
              advance((v) => v + 1);
              show(true);
              note("");
              set(undefined);
              retain(undefined);
              wait(false);
            }}
          />
          <input
            type="file"
            aria-label={t("photo")}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) load(file).catch(fail);
              e.target.value = "";
            }}
          />
          <canvas
            ref={canvas}
            hidden={!ready}
            onClick={(e) => {
              const c = e.currentTarget,
                b = c.getBoundingClientRect(),
                ctx = c.getContext("2d")!;
              const size = c.width * 0.16;
              ctx.fillStyle = "#000";
              ctx.fillRect(
                ((e.clientX - b.left) * c.width) / b.width - size / 2,
                ((e.clientY - b.top) * c.height) / b.height - size / 2,
                size,
                size,
              );
              current.current++;
              advance((v) => v + 1);
              wait(false);
              retain(undefined);
              set(undefined);
              note("");
            }}
          />
          <div hidden={!ready}>
            <Frames t={t} canvas={canvas} version={version} captured={captured} />
          </div>
          {ready && (
            <>
              <p>{t("cover")}</p>
              <button
                disabled={pending}
                onClick={() => {
                  const id = ++current.current;
                  note("…");
                  wait(true);
                  canvas.current!.toBlob(
                    (blob) => {
                      if (id !== current.current) return;
                      if (!blob) {
                        wait(false);
                        fail();
                        return;
                      }
                      const file = new File([blob], "covered.jpg", { type: "image/jpeg" });
                      request?.();
                      uploadPhoto(file)
                        .then((r) => {
                          if (id !== current.current && r.id)
                            void fetch("/api/v1/photos/" + r.id, { method: "DELETE" }).catch(() => {});
                          if (id === current.current) {
                            retain({ data: r, file });
                            set(r.detections);
                            note("");
                          }
                        })
                        .catch(() => {
                          if (id === current.current) fail();
                        })
                        .finally(() => {
                          if (id === current.current) wait(false);
                        });
                    },
                    "image/jpeg",
                    0.9,
                  );
                }}
              >
                {t("detect")}
              </button>
            </>
          )}
          {det && (
            <>
              <Findings detections={det} t={t} />
              <button
                onClick={() => {
                  if (attach && upload) {
                    kept.current = upload.data.id;
                    attach(upload.data, upload.file);
                  } else change({ image: [...new Set(det.map((x) => x.label))] });
                  close();
                }}
              >
                {t("confirm")}
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <Dictate
            lang={lang}
            t={t}
            active={device}
            onActive={onDevice}
            disabled={active}
            done={(s) => {
              current.current++;
              edit(s);
              note(t("verifyWords"));
            }}
          />
          <button disabled={device} onClick={() => (active ? rec.current?.stop() : start().catch(fail))}>
            {active ? "● " + secs + " s · " + t("stop") : t("voice") + " ●"}
          </button>
          {audio && !device && (
            <>
              <audio controls src={url} />
              <button
                onClick={() => {
                  current.current++;
                  save(undefined);
                  link("");
                  edit("");
                  note("");
                }}
              >
                {t("clear")}
              </button>
              <button
                onClick={() => {
                  const id = ++current.current;
                  note("…");
                  toWav(audio)
                    .then((wav) => {
                      if (id !== current.current) throw Error();
                      request?.();
                      return transcribeVoice(wav);
                    })
                    .then((r) => {
                      if (id !== current.current) return;
                      edit(r.transcript);
                      note(r.transcript ? t("verifyWords") : t("?"));
                    })
                    .catch(() => {
                      if (id === current.current) fail();
                    });
                }}
              >
                {t("sendAudio")}
              </button>
            </>
          )}
          <textarea
            disabled={device}
            maxLength={1000}
            aria-label={t("proposal")}
            placeholder={t("hint")}
            value={text}
            onChange={(e) => {
              current.current++;
              edit(e.target.value);
              note("");
            }}
          />
          <strong>
            {t("proposal")} · {t(proposed ? "level" : "event")}
          </strong>
          <del>{proposed ? t(d.level) : d.text}</del>
          <p>{proposed ? t(proposed) : text}</p>
          <button
            disabled={!text.trim() || text.length > 1000 || active || device}
            onClick={() => {
              change(proposed ? { level: proposed, coordinates: undefined } : { text });
              close();
            }}
          >
            {t("replace")}
          </button>
        </>
      )}
      <p role="status">{msg}</p>
    </div>
  );
}
