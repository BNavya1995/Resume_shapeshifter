import { buildComparisonReportHtml } from "@/lib/pdf/build-comparison";
import { buildTailoredResumeHtml } from "@/lib/pdf/build-tailored";
import { renderHtmlToPdf } from "@/lib/pdf/render";
import type { TailoringRun } from "@/lib/schemas";

export async function renderTailoredResume(run: TailoringRun): Promise<Buffer> {
  const html = buildTailoredResumeHtml(run);
  return renderHtmlToPdf(html);
}

export async function renderComparison(run: TailoringRun): Promise<Buffer> {
  const html = buildComparisonReportHtml(run);
  return renderHtmlToPdf(html);
}
