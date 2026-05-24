import { EXPORT_DISCLAIMER } from "@/lib/constants";
import { escapeHtml, stripMarkdown, textToHtml } from "@/lib/pdf/escape";
import type { ImportanceLevel, ResumeGap, TailoringRun } from "@/lib/schemas";
import { fillTemplate, loadTemplate } from "@/lib/pdf/template";

const IMPORTANCE_RANK: Record<ImportanceLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

function sortGaps(gaps: ResumeGap[]): ResumeGap[] {
  return [...gaps].sort(
    (a, b) => IMPORTANCE_RANK[b.importance] - IMPORTANCE_RANK[a.importance],
  );
}

function buildHeader(run: TailoringRun): string {
  const title = run.jdSource.jobTitle || "Target role";
  const company = run.jdSource.company;
  const roleLine = company ? `${title} @ ${company}` : title;
  return `<h1>${escapeHtml(roleLine)}</h1>`;
}

function buildScores(run: TailoringRun): string {
  const before = run.matchBefore?.overallScore;
  const after = run.matchAfter?.overallScore;
  const beforeLabel =
    before !== undefined ? Math.round(before).toString() : "N/A";
  const afterLabel = after !== undefined ? Math.round(after).toString() : "N/A";

  return `<div class="scores">
    <p><strong>Match score:</strong> ${beforeLabel} → ${afterLabel}</p>
    ${
      run.matchAfter?.explanation
        ? `<p class="explanation">${textToHtml(run.matchAfter.explanation)}</p>`
        : run.matchBefore?.explanation
          ? `<p class="explanation">${textToHtml(run.matchBefore.explanation)}</p>`
          : ""
    }
  </div>`;
}

function buildJdSummary(run: TailoringRun): string {
  const jd = run.jdSource;
  const required = jd.requiredSkills.slice(0, 12).map(escapeHtml).join(", ");
  const responsibilities = jd.responsibilities
    .slice(0, 5)
    .map((r) => `<li>${escapeHtml(stripMarkdown(r))}</li>`)
    .join("");

  return `<section class="jd-summary">
    <h2>Job description summary</h2>
    ${required ? `<p><strong>Required skills:</strong> ${required}</p>` : ""}
    ${
      responsibilities
        ? `<p><strong>Top responsibilities:</strong></p><ul>${responsibilities}</ul>`
        : ""
    }
  </section>`;
}

function buildBulletRows(run: TailoringRun): string {
  const tailored = run.tailored;
  if (!tailored) return "<p>No tailored content.</p>";

  const rows: string[] = [];

  for (const entry of tailored.tailoredExperience) {
    const jobLabel = [entry.title, entry.company].filter(Boolean).join(" — ");
    if (jobLabel) {
      rows.push(
        `<tr class="job-header"><td colspan="2"><strong>${escapeHtml(jobLabel)}</strong></td></tr>`,
      );
    }

    for (const bullet of entry.bullets) {
      const changed =
        bullet.original.trim() !== bullet.tailored.trim();
      const rowClass = changed ? "changed" : "";
      rows.push(`<tr class="${rowClass}">
        <td class="original">${textToHtml(bullet.original)}</td>
        <td class="tailored">${textToHtml(bullet.tailored)}</td>
      </tr>`);
    }
  }

  if (rows.length === 0) {
    return "<p>No experience bullets to compare.</p>";
  }

  return `<table class="comparison">
    <thead>
      <tr>
        <th>Original</th>
        <th>Tailored</th>
      </tr>
    </thead>
    <tbody>${rows.join("")}</tbody>
  </table>`;
}

function buildGapsTable(run: TailoringRun): string {
  const gaps = sortGaps(run.gaps?.gaps ?? []).slice(0, 15);
  if (gaps.length === 0) {
    return "<p>No gaps flagged.</p>";
  }

  const rows = gaps
    .map(
      (gap) => `<tr>
      <td>${escapeHtml(gap.name)}</td>
      <td>${escapeHtml(gap.importance)}</td>
      <td>${textToHtml(gap.suggestedAction || gap.jdEvidence)}</td>
    </tr>`,
    )
    .join("");

  return `<table class="gaps">
    <thead>
      <tr><th>Gap</th><th>Importance</th><th>Suggested action</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

export function buildComparisonReportHtml(run: TailoringRun): string {
  const template = loadTemplate("comparison-report.html");

  return fillTemplate(template, {
    HEADER: buildHeader(run),
    SCORES: buildScores(run),
    JD_SUMMARY: buildJdSummary(run),
    BULLET_ROWS: buildBulletRows(run),
    GAPS: `<section><h2>Gap analysis</h2>${buildGapsTable(run)}</section>`,
    DISCLAIMER: `<footer class="disclaimer"><p>${escapeHtml(EXPORT_DISCLAIMER)}</p></footer>`,
  });
}
