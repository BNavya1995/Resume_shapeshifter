import type { ChatMessage } from "@/lib/llm/client";
import type { JobDescriptionProfile, ResumeProfile } from "@/lib/schemas";
import { MatchScoreExplanationLlmSchema } from "@/lib/schemas";
import { PROMPT_VERSION, TRUTHFULNESS_SYSTEM_PROMPT } from "@/prompts/_system";

export { PROMPT_VERSION };

export const matchScoringSchema = MatchScoreExplanationLlmSchema;

export function buildMatchScoringMessages(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
  deterministicSummary: string,
): ChatMessage[] {
  return [
    { role: "system", content: TRUTHFULNESS_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Explain how well this resume matches the job description. Respond with JSON only.

Do NOT invent numeric scores — only return:
- explanation: 2-4 sentence human-readable summary
- criticalMissingRequirements: array of up to 10 skill/requirement names still missing or weak on the resume

Deterministic scoring summary (for your reference):
${deterministicSummary}

<resume_profile>
${JSON.stringify(resume)}
</resume_profile>

<job_description_profile>
${JSON.stringify(jd)}
</job_description_profile>`,
    },
  ];
}
