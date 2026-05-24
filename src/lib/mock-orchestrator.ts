import { readFileSync } from "node:fs";
import { join } from "node:path";
import { v4 as uuidv4 } from "uuid";

import {
  GapAnalysisSchema,
  JobDescriptionProfileSchema,
  MatchScoreSchema,
  ResumeProfileSchema,
  TailoredResumeSchema,
  TailoringRunSchema,
  type GapAnalysis,
  type JobDescriptionProfile,
  type MatchScore,
  type ResumeProfile,
  type TailoredResume,
  type TailoringRun,
} from "@/lib/schemas";

function loadJsonFixture<T>(filename: string): T {
  const path = join(process.cwd(), "fixtures", filename);
  return JSON.parse(readFileSync(path, "utf-8")) as T;
}

function loadResumeFixture(): ResumeProfile {
  return ResumeProfileSchema.parse(loadJsonFixture("sample-resume.json"));
}

function loadJdFixture(): JobDescriptionProfile {
  return JobDescriptionProfileSchema.parse(loadJsonFixture("sample-jd.json"));
}

function loadMatchBefore(): MatchScore {
  const run = TailoringRunSchema.parse(
    loadJsonFixture("sample-tailoring-run.json"),
  );
  if (!run.matchBefore) {
    throw new Error("sample-tailoring-run.json missing matchBefore");
  }
  return MatchScoreSchema.parse(run.matchBefore);
}

function loadGaps(): GapAnalysis {
  const run = TailoringRunSchema.parse(
    loadJsonFixture("sample-tailoring-run.json"),
  );
  if (!run.gaps) {
    throw new Error("sample-tailoring-run.json missing gaps");
  }
  return GapAnalysisSchema.parse(run.gaps);
}

function loadTailored(): TailoredResume {
  const run = TailoringRunSchema.parse(
    loadJsonFixture("sample-tailoring-run.json"),
  );
  if (!run.tailored) {
    throw new Error("sample-tailoring-run.json missing tailored");
  }
  return TailoredResumeSchema.parse(run.tailored);
}

function loadMatchAfter(): MatchScore {
  const run = TailoringRunSchema.parse(
    loadJsonFixture("sample-tailoring-run.json"),
  );
  if (!run.matchAfter) {
    throw new Error("sample-tailoring-run.json missing matchAfter");
  }
  return MatchScoreSchema.parse(run.matchAfter);
}

/** Normalize pasted text (P1-IN-06). */
import { normalizeUnicodeInput } from "@/lib/normalize-text";

export function normalizeInputText(text: string): string {
  return normalizeUnicodeInput(text).replace(/\r\n/g, "\n").trim();
}

export interface MockAnalyzeInput {
  resumeText: string;
  jdText: string;
  runId?: string;
}

/**
 * Simulates analyze: structured profiles + matchBefore + gaps.
 * Ignores raw text content in Phase 1 (always uses fixture profiles).
 */
export function mockAnalyze(input: MockAnalyzeInput): TailoringRun {
  const id = input.runId ?? uuidv4();
  const run = TailoringRunSchema.parse({
    id,
    createdAt: new Date().toISOString(),
    status: "analyzed",
    resumeSource: loadResumeFixture(),
    jdSource: loadJdFixture(),
    matchBefore: loadMatchBefore(),
    gaps: loadGaps(),
  });
  return run;
}

export function mockTailor(existing: TailoringRun): TailoringRun {
  if (existing.status !== "analyzed" && existing.status !== "tailored") {
    throw new Error("Run must be analyzed before tailoring");
  }

  return TailoringRunSchema.parse({
    ...existing,
    status: "tailored",
    tailored: loadTailored(),
    matchAfter: loadMatchAfter(),
  });
}

/** For tests: validate sample tailoring run fixture end-to-end. */
export function loadSampleTailoringRunFixture(): TailoringRun {
  return TailoringRunSchema.parse(
    loadJsonFixture("sample-tailoring-run.json"),
  );
}
