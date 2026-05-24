import type { ResumeProfile, TailoredResume } from "@/lib/schemas";
import { escapeHtml } from "@/lib/pdf/escape";

/** Deterministic merge for PDF export — no LLM (P3-LLM-03). */
export function buildTailoredResumeSections(
  resume: ResumeProfile,
  tailored: TailoredResume,
): {
  contactHtml: string;
  summaryHtml: string;
  skillsHtml: string;
  experienceHtml: string;
  educationHtml: string;
} {
  const contactParts = Object.entries(resume.contact)
    .filter(([, v]) => v.trim())
    .map(([, v]) => escapeHtml(v));
  const contactHtml =
    contactParts.length > 0
      ? `<p class="contact">${contactParts.join(" · ")}</p>`
      : "";

  const summaryHtml = tailored.tailoredSummary
    ? `<section><h2>Summary</h2><p>${escapeHtml(tailored.tailoredSummary)}</p></section>`
    : "";

  const skillsHtml =
    tailored.tailoredSkills.length > 0
      ? `<section><h2>Skills</h2><p>${tailored.tailoredSkills.map(escapeHtml).join(" · ")}</p></section>`
      : "";

  const experienceBlocks = tailored.tailoredExperience
    .map((entry) => {
      const header = [entry.title, entry.company].filter(Boolean).join(" — ");
      const bullets = entry.bullets
        .map((b) => `<li>${escapeHtml(b.tailored)}</li>`)
        .join("");
      return `<div class="job"><h3>${escapeHtml(header)}</h3><ul>${bullets}</ul></div>`;
    })
    .join("");

  const experienceHtml = experienceBlocks
    ? `<section><h2>Experience</h2>${experienceBlocks}</section>`
    : "";

  const educationBlocks = resume.education
    .map((edu) => {
      const line = [edu.degree, edu.institution, edu.endDate]
        .filter(Boolean)
        .join(" — ");
      return line ? `<li>${escapeHtml(line)}</li>` : "";
    })
    .filter(Boolean)
    .join("");

  const educationHtml = educationBlocks
    ? `<section><h2>Education</h2><ul>${educationBlocks}</ul></section>`
    : "";

  return {
    contactHtml,
    summaryHtml,
    skillsHtml,
    experienceHtml,
    educationHtml,
  };
}
