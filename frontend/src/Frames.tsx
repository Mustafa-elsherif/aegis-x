import { useEffect, useRef, useState } from "react";
import type { Translate, Word } from "./words";

type Frame = {
  pixels: number[];
  ratio: number;
  digest: string;
  preview: string;
  received: string;
  captured: string;
};
async function frame(c: HTMLCanvasElement, salt: string, captured: string): Promise<Frame> {
  const small = document.createElement("canvas");
  small.width = 64;
  small.height = 48;
  const ctx = small.getContext("2d")!;
  ctx.drawImage(c, 0, 0, 64, 48);
  const a = ctx.getImageData(0, 0, 64, 48).data,
    pixels = [];
  for (let i = 0; i < a.length; i += 4) pixels.push(Math.round((a[i] * 3 + a[i + 1] * 6 + a[i + 2]) / 10));
  const preview = c.toDataURL("image/jpeg", 0.9);
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + preview));
  return {
    pixels,
    ratio: c.width / c.height,
    digest: Array.from(new Uint8Array(hash)).join("-"),
    preview,
    received: new Date().toISOString(),
    captured,
  };
}
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
function compareFrames(a: Frame, b: Frame): { label: Word; blocks: number[] } {
  const result = (label: Word, blocks: number[] = []) => ({ label, blocks });
  if (a.digest === b.digest) return result("repeatFrame");
  if (Math.abs(a.ratio / b.ratio - 1) > 0.03) return result("moved");
  for (const p of [a.pixels, b.pixels]) {
    const brightness = mean(p);
    if (brightness < 22 || brightness > 236 || mean(p.map((x, i) => Math.abs(x - (p[i + 1] ?? x)))) < 4)
      return result("quality");
  }
  const delta = b.pixels.map((v, i) => v - a.pixels[i]);
  const bias = [...delta].sort((a, b) => a - b)[1536];
  const blocks: number[] = [];
  for (let i = 0; i < 48; i++) {
    let sum = 0;
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++)
        sum += Math.abs(delta[(Math.floor(i / 8) * 8 + y) * 64 + (i % 8) * 8 + x] - bias);
    if (sum / 64 > 20) blocks.push(i);
  }
  if (blocks.length > 12 || mean(delta.map((v) => Math.abs(v - bias))) > 17) return result("moved");
  if (Math.abs(bias) > 12) return result("lighting");
  return blocks.length ? result("difference", blocks) : result("similar");
}
export function Frames({
  canvas,
  t,
  captured,
  version,
}: {
  canvas: React.RefObject<HTMLCanvasElement | null>;
  t: Translate;
  captured: string;
  version: number;
}) {
  const salt = useRef("");
  const [first, pin] = useState<Frame>(),
    [second, set] = useState<Frame>();
  const [matched, confirm] = useState(false),
    [linked, link] = useState(false);
  const [error, fail] = useState(false);
  const generation = useRef(0);
  const [oldVersion, rememberVersion] = useState(version);
  if (oldVersion !== version) {
    rememberVersion(version);
    set(undefined);
    confirm(false);
    link(false);
  }
  useEffect(() => {
    const invalidate = () => {
      generation.current++;
    };
    return invalidate;
  }, [version]);
  const outcome = first && second && compareFrames(first, second);
  async function remember() {
    const id = ++generation.current;
    try {
      salt.current ||= crypto.randomUUID();
      const f = await frame(canvas.current!, salt.current, captured);
      if (id !== generation.current) return;
      if (first) set(f);
      else pin(f);
    } catch {
      fail(true);
    }
  }
  return (
    <details className="ax-frames">
      <summary>{t("compareFrames")}</summary>
      <p>{t("frameConsent")}</p>
      <button disabled={!!first && !matched} onClick={remember}>
        {first ? t("compareFrames") : t("pinFrame")}
      </button>
      {first && (
        <>
          <button
            onClick={() => {
              generation.current++;
              pin(undefined);
              set(undefined);
              confirm(false);
              link(false);
            }}
          >
            {t("clear")}
          </button>
          <label className="ax-check">
            <input
              type="checkbox"
              checked={matched}
              onChange={(e) => {
                confirm(e.target.checked);
                set(undefined);
                link(false);
              }}
            />
            {t("angle")}
          </label>
          <div className="ax-accounts">
            {[first, second].map(
              (f, i) =>
                f && (
                  <div key={i}>
                    <div className="ax-photo">
                      <img src={f.preview} alt={t("photo") + " " + (i + 1)} />
                      {i === 1 &&
                        outcome &&
                        outcome.blocks.map((k) => (
                          <span
                            key={k}
                            style={{
                              left: (k % 8) * 12.5 + "%",
                              top: (Math.floor(k / 8) * 100) / 6 + "%",
                              width: "12.5%",
                              height: "16.67%",
                            }}
                          />
                        ))}
                    </div>
                    <small>
                      {t("time")} · {f.captured || t("?")}
                      <br />
                      {t("added")} · {f.received.slice(11, 19)} UTC
                    </small>
                  </div>
                ),
            )}
          </div>
          {outcome && (
            <div role="status" className="ax-warn">
              <strong>{t(outcome.label)}</strong>
              {outcome.label === "similar" && (
                <label className="ax-check">
                  <input type="checkbox" checked={linked} onChange={(e) => link(e.target.checked)} />
                  {t("linkFrames")}
                </label>
              )}
              {(linked || outcome.label === "repeatFrame") && <p>{t("oneFrame")}</p>}
              <p>{t("frameLimits")}</p>
            </div>
          )}
        </>
      )}
      {error && <p role="alert">{t("unavailable")}</p>}
    </details>
  );
}
export function Camera({ t, capture }: { t: Translate; capture: (video: HTMLVideoElement) => void }) {
  const video = useRef<HTMLVideoElement>(null),
    generation = useRef(0),
    stream = useRef<MediaStream | null>(null);
  const [active, show] = useState(false),
    [error, fail] = useState(false);
  function stop() {
    generation.current++;
    stream.current?.getTracks().forEach((tr) => tr.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    show(false);
  }
  useEffect(() => {
    function pause() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", pause);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      stop();
    };
  }, []);
  async function start(facingMode: string) {
    stop();
    fail(false);
    const id = generation.current;
    try {
      const st = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 } },
        audio: false,
      });
      if (id !== generation.current || !video.current) {
        st.getTracks().forEach((tr) => tr.stop());
        return;
      }
      stream.current = st;
      video.current.srcObject = st;
      show(true);
      st.getVideoTracks()[0].onended = () => {
        if (id === generation.current) stop();
      };
      await video.current.play();
    } catch {
      if (id === generation.current) {
        stop();
        fail(true);
      }
    }
  }
  return (
    <div className="ax-row">
      <button onClick={() => start("environment")}>{t("camera")}</button>
      <button onClick={() => start("user")}>{t("front")}</button>
      <video hidden={!active} ref={video} playsInline muted style={{ width: "100%" }} />
      {active && (
        <>
          <button
            onClick={() => {
              if (video.current?.videoWidth) {
                capture(video.current);
                stop();
              }
            }}
          >
            {t("capture")}
          </button>
          <button onClick={stop}>{t("stop")}</button>
        </>
      )}
      {error && <p role="alert">{t("unavailable")}</p>}
    </div>
  );
}
