import { buildTailoredResumeSections } from "@/lib/resume-assembly";
import type { TailoringRun } from "@/lib/schemas";
import { fillTemplate, loadTemplate } from "@/lib/pdf/template";

export function buildTailoredResumeHtml(run: TailoringRun): string {
  if (!run.tailored) {
    throw new Error("Tailoring run has no tailored resume");
  }

  const sections = buildTailoredResumeSections(run.resumeSource, run.tailored);
  const template = loadTemplate("tailored-resume.html");

  return fillTemplate(template, {
    TITLE: run.jdSource.jobTitle || "Tailored Resume",
    BODY: [
      sections.contactHtml,
      sections.summaryHtml,
      sections.skillsHtml,
      sections.experienceHtml,
      sections.educationHtml,
    ].join("\n"),
  });
}
