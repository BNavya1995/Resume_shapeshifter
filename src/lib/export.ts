import { assertExportAllowed } from "@/lib/export-guards";
import { AppError, ErrorCode } from "@/lib/errors";
import { sanitizeExportBasename } from "@/lib/pdf/filename";
import {
  TailoringRunSchema,
  type TailoringRun,
} from "@/lib/schemas";
import {
  renderComparison,
  renderTailoredResume,
} from "@/services/pdf-generator";

export interface ExportPdfFile {
  filename: string;
  contentType: "application/pdf";
  base64: string;
}

export interface ExportResult {
  run: TailoringRun;
  tailoredPdf: ExportPdfFile;
  comparisonPdf: ExportPdfFile;
}

export function assertExportable(run: TailoringRun): void {
  if (run.status !== "tailored" && run.status !== "exported") {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Complete tailoring before exporting PDFs.",
    );
  }

  if (!run.tailored) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Tailoring run is missing tailored resume data.",
    );
  }
}

export async function orchestrateExport(
  run: TailoringRun,
  options?: { userConfirmations?: Record<string, boolean> },
): Promise<ExportResult> {
  const mergedRun = TailoringRunSchema.parse({
    ...run,
    userConfirmations: {
      ...run.userConfirmations,
      ...options?.userConfirmations,
    },
  });

  assertExportable(mergedRun);
  assertExportAllowed(mergedRun);

  const [tailoredBuffer, comparisonBuffer] = await Promise.all([
    renderTailoredResume(mergedRun),
    renderComparison(mergedRun),
  ]);

  const base = sanitizeExportBasename(
    run.jdSource.jobTitle,
    run.jdSource.company,
  );

  const updatedRun = TailoringRunSchema.parse({
    ...mergedRun,
    status: "exported",
    exportArtifacts: {
      tailoredPdfUrl: undefined,
      comparisonPdfUrl: undefined,
    },
  });

  return {
    run: updatedRun,
    tailoredPdf: {
      filename: `${base}-tailored-resume.pdf`,
      contentType: "application/pdf",
      base64: tailoredBuffer.toString("base64"),
    },
    comparisonPdf: {
      filename: `${base}-comparison-report.pdf`,
      contentType: "application/pdf",
      base64: comparisonBuffer.toString("base64"),
    },
  };
}
