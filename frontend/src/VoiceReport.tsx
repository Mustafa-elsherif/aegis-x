import { createPortal } from "react-dom";
import { useState } from "react";
import { Media } from "./Inputs";
import { Dialog } from "./Journey";
import { empty } from "./report";
import type { Lang } from "./i18n";
import { words } from "./words";

/** The report form and the model workspace share the same consent and preview steps. */
export function VoiceReport({
  lang,
  text,
  replace,
}: {
  lang: Lang;
  text: string;
  replace: (text: string) => void;
}) {
  const [open, show] = useState(false);
  const close = () => show(false);
  const t = words(lang);
  return (
    <>
      <button type="button" className="console-voice-button" onClick={() => show(true)}>
        {t("voice")} +
      </button>
      {open &&
        createPortal(
          <div className="journey ax-media">
            <Dialog title={t("voice")} close={close}>
              <Media
                lang={lang}
                t={t}
                kind="voice"
                d={{ ...empty(), text }}
                close={close}
                change={(patch) => {
                  if (patch.text !== undefined) replace(patch.text);
                }}
                plainText
              />
            </Dialog>
          </div>,
          document.body,
        )}
    </>
  );
}
