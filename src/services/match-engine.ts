import {
  buildDeterministicSummary,
  computeDeterministicMatchScore,
  mergeMatchScore,
} from "@/lib/scoring";
import { runPrompt } from "@/lib/llm/run-prompt";
import type { JobDescriptionProfile, MatchScore, ResumeProfile } from "@/lib/schemas";
import {
  buildMatchScoringMessages,
  matchScoringSchema,
} from "@/prompts/match-scoring";

export async function scoreMatch(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): Promise<MatchScore> {
  const deterministic = computeDeterministicMatchScore(resume, jd);
  const summary = buildDeterministicSummary(deterministic);

  const llm = await runPrompt({
    name: "match-scoring",
    messages: buildMatchScoringMessages(resume, jd, summary),
    schema: matchScoringSchema,
    maxTokens: 1024,
  });

  return mergeMatchScore(deterministic, llm.data);
}
