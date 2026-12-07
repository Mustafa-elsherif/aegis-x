import { useState } from "react";
import { generateIapPdf } from "./api";
import type { Lang, Strings } from "./i18n";

interface IapButtonProps {
  runId: string;
  lang: Lang;
  t: Pick<Strings, "iapDownload" | "iapGenerating" | "iapError">;
}

/** Downloads the Incident Action Plan as a PDF in the reader's language. */
export function IapButton({ runId, lang, t }: IapButtonProps) {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const blob = await generateIapPdf(runId, lang);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `aegis-x-action-plan-${lang}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Revoking at once can cancel the download in some browsers; give it a moment.
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="iap-button-container">
      <button className="iap-button" onClick={handleDownload} disabled={loading} aria-busy={loading} type="button">
        {loading ? t.iapGenerating : t.iapDownload}
      </button>
      {failed && (
        <p className="iap-error" role="alert">
          {t.iapError}
        </p>
      )}
    </div>
  );
}
