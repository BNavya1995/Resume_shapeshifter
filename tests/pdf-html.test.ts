import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { buildComparisonReportHtml } from "@/lib/pdf/build-comparison";
import { buildTailoredResumeHtml } from "@/lib/pdf/build-tailored";
import { escapeHtml } from "@/lib/pdf/escape";
import { sanitizeExportBasename } from "@/lib/pdf/filename";
import { TailoringRunSchema } from "@/lib/schemas";

const fixture = TailoringRunSchema.parse(
  JSON.parse(
    readFileSync(
      join(process.cwd(), "fixtures", "sample-tailoring-run.json"),
      "utf-8",
    ),
  ),
);

describe("escapeHtml", () => {
  it("escapes XSS characters (P3-TPL-01)", () => {
    expect(escapeHtml('<script>alert("x")</script>')).not.toContain("<script>");
  });
});

describe("sanitizeExportBasename", () => {
  it("removes slashes from job title (P3-UI-03)", () => {
    expect(sanitizeExportBasename("Full/Stack", "Co/Ltd")).not.toContain("/");
  });
});

describe("buildTailoredResumeHtml", () => {
  it("produces HTML with tailored summary", () => {
    const html = buildTailoredResumeHtml(fixture);
    expect(html).toContain("Full-stack software engineer");
    expect(html).not.toContain("<script>");
  });
});

describe("buildComparisonReportHtml", () => {
  it("includes scores and disclaimer", () => {
    const html = buildComparisonReportHtml(fixture);
    expect(html).toContain("62");
    expect(html).toContain("78");
    expect(html).toContain("Verify all content");
    expect(html).toContain('class="changed"');
  });

  it("escapes malicious contact in comparison context", () => {
    const evil = TailoringRunSchema.parse({
      ...fixture,
      resumeSource: {
        ...fixture.resumeSource,
        contact: { name: "<img onerror=alert(1)>" },
      },
    });
    const html = buildComparisonReportHtml(evil);
    expect(html).not.toContain("<img");
  });
});
