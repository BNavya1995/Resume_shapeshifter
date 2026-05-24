import { MAX_GAPS } from "@/lib/constants";
import { runPrompt } from "@/lib/llm/run-prompt";
import {
  GapAnalysisSchema,
  type GapAnalysis,
  type JobDescriptionProfile,
  type ResumeProfile,
} from "@/lib/schemas";
import {
  buildGapAnalysisMessages,
  gapAnalysisSchema,
} from "@/prompts/gap-analysis";

export async function analyzeGaps(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): Promise<GapAnalysis> {
  const result = await runPrompt({
    name: "gap-analysis",
    messages: buildGapAnalysisMessages(resume, jd),
    schema: gapAnalysisSchema,
    maxTokens: 4096,
  });

  const gaps = result.data.gaps
    .slice(0, MAX_GAPS)
    .map((gap) => ({
      ...gap,
      canSafelyAdd: false as const,
    }));

  return GapAnalysisSchema.parse({ gaps });
}
