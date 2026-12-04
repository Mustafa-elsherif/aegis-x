import { useState } from "react";
import { generateIapPdf } from "./api";

interface IapButtonProps {
  runId: string;
  t: any;
}

export function IapButton({ runId, t }: IapButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setLoading(true);
    setError(null);
    try {
      const blob = await generateIapPdf(runId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `iap-${runId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="iap-button-container">
      <button
        className="iap-button"
        onClick={handleDownload}
        disabled={loading}
        type="button"
      >
        {loading ? t.iapGenerating : t.iapDownload}
      </button>
      {error && <p className="iap-error">{t.iapError}: {error}</p>}
    </div>
  );
}