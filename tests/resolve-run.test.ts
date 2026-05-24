import { describe, expect, it, beforeEach } from "vitest";

import { AppError } from "@/lib/errors";
import { resolveTailoringRun } from "@/lib/resolve-run";
import { getRun, saveRun } from "@/lib/run-store";
import type { TailoringRun } from "@/lib/schemas";

const RUN_ID = "550e8400-e29b-41d4-a716-446655440099";

function minimalRun(overrides?: Partial<TailoringRun>): TailoringRun {
  return {
    id: RUN_ID,
    createdAt: new Date().toISOString(),
    status: "analyzed",
    resumeSource: {
      contact: {},
      summary: "Engineer",
      skills: ["TypeScript"],
      experience: [],
      projects: [],
      education: [],
      certifications: [],
    },
    jdSource: {
      jobTitle: "Engineer",
      company: "Co",
      requiredSkills: [],
      preferredSkills: [],
      responsibilities: [],
      qualifications: [],
      tools: [],
      keywords: [],
      seniorityLevel: "",
      domainSignals: [],
    },
    matchBefore: {
      overallScore: 50,
      skillCoverageScore: 50,
      responsibilityAlignmentScore: 50,
      keywordScore: 50,
      seniorityScore: 50,
      criticalMissingRequirements: [],
      explanation: "",
    },
    gaps: { gaps: [] },
    ...overrides,
  };
}

describe("resolveTailoringRun", () => {
  beforeEach(() => {
    // fresh map per test file run — store is global; clear by overwriting
    const stale = getRun(RUN_ID);
    if (stale) {
      saveRun({ ...stale, id: "00000000-0000-4000-8000-000000000001" });
    }
  });

  it("uses client run when server store is empty (Vercel)", () => {
    const client = minimalRun();
    const resolved = resolveTailoringRun({
      runId: RUN_ID,
      clientRun: client,
    });
    expect(resolved.id).toBe(RUN_ID);
    expect(getRun(RUN_ID)?.status).toBe("analyzed");
  });

  it("throws when neither store nor client run exists", () => {
    expect(() =>
      resolveTailoringRun({
        runId: "00000000-0000-4000-8000-000000000099",
      }),
    ).toThrow(AppError);
  });

  it("rejects run id mismatch", () => {
    expect(() =>
      resolveTailoringRun({
        runId: RUN_ID,
        clientRun: minimalRun({
          id: "550e8400-e29b-41d4-a716-446655440088",
        }),
      }),
    ).toThrow(AppError);
  });
});
