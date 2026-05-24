"use client";

import { useState } from "react";

import { AlertBanner } from "@/components/AlertBanner";
import { Button } from "@/components/ui/button";
import { EXPORT_DISCLAIMER } from "@/lib/constants";
import { exportRun, ClientApiError } from "@/lib/client-api";
import { getUnconfirmedHighRiskBulletIds } from "@/lib/guardrails";
import type { TailoringRun } from "@/lib/schemas";

const STRICT_EXPORT =
  process.env.NEXT_PUBLIC_STRICT_EXPORT === "true";

interface PDFExportButtonProps {
  runId: string;
  run: TailoringRun;
  disabled?: boolean;
  onExported?: (run: TailoringRun) => void;
}

function downloadBase64Pdf(filename: string, base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function PDFExportButton({
  runId,
  run,
  disabled = false,
  onExported,
}: PDFExportButtonProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unconfirmedRisky = run.tailored
    ? getUnconfirmedHighRiskBulletIds(
        run.tailored,
        run.userConfirmations ?? {},
      )
    : [];
  const blockedByStrict =
    STRICT_EXPORT && unconfirmedRisky.length > 0;

  const handleExport = async () => {
    if (!acknowledged || disabled || isExporting || blockedByStrict) return;

    setIsExporting(true);
    setError(null);
    setShowModal(false);

    try {
      const result = await exportRun({
        runId,
        run,
        userConfirmations: run.userConfirmations,
      });
      downloadBase64Pdf(result.tailoredPdf.filename, result.tailoredPdf.base64);
      await new Promise((r) => setTimeout(r, 400));
      downloadBase64Pdf(
        result.comparisonPdf.filename,
        result.comparisonPdf.base64,
      );
      onExported?.(result.run);
    } catch (err) {
      if (err instanceof ClientApiError) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError("Network error. Check your connection and try again.");
      } else {
        setError("PDF export failed. Ensure Playwright Chromium is installed.");
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {STRICT_EXPORT && unconfirmedRisky.length > 0 && (
        <AlertBanner variant="warning">
          Strict export mode: confirm {unconfirmedRisky.length} high-risk bullet
          {unconfirmedRisky.length === 1 ? "" : "s"} in the review list above.
        </AlertBanner>
      )}

      <label className="flex gap-2 text-sm leading-relaxed text-foreground/80">
        <input
          type="checkbox"
          className="mt-1"
          checked={acknowledged}
          onChange={(e) => setAcknowledged(e.target.checked)}
          disabled={disabled || isExporting}
        />
        <span>{EXPORT_DISCLAIMER}</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={disabled || !acknowledged || isExporting || blockedByStrict}
          onClick={() => setShowModal(true)}
        >
          {isExporting ? "Generating PDFs…" : "Export PDFs…"}
        </Button>
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
        >
          <div className="max-w-md rounded-lg border border-foreground/10 bg-background p-6 shadow-lg">
            <h4 id="export-modal-title" className="text-lg font-semibold">
              Confirm export
            </h4>
            <p className="mt-2 text-sm text-foreground/75">
              You are about to download tailored and comparison PDFs. Verify every
              bullet is truthful and accurate. This export does not call the AI
              again.
            </p>
            {blockedByStrict && (
              <p className="mt-2 text-sm text-amber-800 dark:text-amber-200">
                {unconfirmedRisky.length} high-risk bullet
                {unconfirmedRisky.length === 1 ? "" : "s"} still need confirmation
                in the review list above.
              </p>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowModal(false)}
                disabled={isExporting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleExport}
                disabled={isExporting}
              >
                {isExporting ? "Exporting…" : "Download PDFs"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-foreground/50">
        Export uses your saved tailoring run only — no additional AI calls.
      </p>
    </div>
  );
}
