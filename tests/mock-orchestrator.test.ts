import { describe, expect, it } from "vitest";

import {
  loadSampleTailoringRunFixture,
  mockAnalyze,
  mockTailor,
} from "@/lib/mock-orchestrator";
import { TailoringRunSchema } from "@/lib/schemas";

describe("mock-orchestrator", () => {
  it("mockAnalyze returns analyzed run", () => {
    const run = mockAnalyze({
      resumeText: "Sample resume text",
      jdText: "Sample JD text",
    });
    expect(run.status).toBe("analyzed");
    expect(run.matchBefore).toBeDefined();
    expect(run.gaps).toBeDefined();
    expect(run.tailored).toBeUndefined();
  });

  it("mockTailor adds tailored profile and matchAfter", () => {
    const analyzed = mockAnalyze({
      resumeText: "a",
      jdText: "b",
    });
    const tailored = mockTailor(analyzed);
    expect(tailored.status).toBe("tailored");
    expect(tailored.tailored?.tailoredExperience.length).toBeGreaterThan(0);
    expect(tailored.matchAfter).toBeDefined();
  });

  it("sample tailoring run fixture validates", () => {
    const run = loadSampleTailoringRunFixture();
    expect(TailoringRunSchema.parse(run).status).toBe("tailored");
  });
});
