import { v4 as uuidv4 } from "uuid";

import { AppError, ErrorCode } from "@/lib/errors";
import { normalizeInputText } from "@/lib/mock-orchestrator";
import {
  TailoringRunSchema,
  type TailoringRun,
} from "@/lib/schemas";
import { validateAnalyzeInputs } from "@/lib/validate-input";
import { analyzeGaps } from "@/services/gap-engine";
import { parseJobDescription } from "@/services/jd-parser";
import { scoreMatch } from "@/services/match-engine";
import { parseResume } from "@/services/resume-parser";
import { tailorResume } from "@/services/tailoring-engine";

export interface AnalyzeOrchestratorInput {
  resumeText: string;
  jdText: string;
  runId?: string;
}

export async function orchestrateAnalyze(
  input: AnalyzeOrchestratorInput,
): Promise<TailoringRun> {
  const resumeText = normalizeInputText(input.resumeText);
  const jdText = normalizeInputText(input.jdText);
  validateAnalyzeInputs(resumeText, jdText);

  const id = input.runId ?? uuidv4();

  const [resumeSource, jdSource] = await Promise.all([
    parseResume(resumeText),
    parseJobDescription(jdText),
  ]);

  const [matchBefore, gaps] = await Promise.all([
    scoreMatch(resumeSource, jdSource),
    analyzeGaps(resumeSource, jdSource),
  ]);

  return TailoringRunSchema.parse({
    id,
    createdAt: new Date().toISOString(),
    status: "analyzed",
    resumeSource,
    jdSource,
    matchBefore,
    gaps,
  });
}

export async function orchestrateTailor(existing: TailoringRun): Promise<TailoringRun> {
  if (existing.status === "draft") {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Complete analysis before generating a tailored resume.",
    );
  }

  if (!existing.resumeSource || !existing.jdSource) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Run is missing parsed resume or job description.",
    );
  }

  const tailored = await tailorResume(existing.resumeSource, existing.jdSource);
  const matchAfter = await scoreMatch(
    {
      ...existing.resumeSource,
      summary: tailored.tailoredSummary,
      skills: tailored.tailoredSkills,
      experience: existing.resumeSource.experience.map((entry, i) => ({
        ...entry,
        bullets:
          tailored.tailoredExperience[i]?.bullets.map((b) => b.tailored) ??
          entry.bullets,
      })),
    },
    existing.jdSource,
  );

  return TailoringRunSchema.parse({
    ...existing,
    status: "tailored",
    tailored,
    matchAfter,
    userConfirmations: {},
  });
}
