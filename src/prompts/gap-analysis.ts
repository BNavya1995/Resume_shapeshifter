import type { ChatMessage } from "@/lib/llm/client";
import type { JobDescriptionProfile, ResumeProfile } from "@/lib/schemas";
import { GapAnalysisLlmSchema } from "@/lib/schemas";
import { PROMPT_VERSION, TRUTHFULNESS_SYSTEM_PROMPT } from "@/prompts/_system";

export { PROMPT_VERSION };

export const gapAnalysisSchema = GapAnalysisLlmSchema;

export function buildGapAnalysisMessages(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): ChatMessage[] {
  return [
    { role: "system", content: TRUTHFULNESS_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Compare the resume to the job description and list gaps. Respond with JSON only.

Schema: { gaps: [{ name, importance: "high"|"medium"|"low", jdEvidence, resumeEvidence, suggestedAction, canSafelyAdd: false }] }

Rules:
- canSafelyAdd must always be false.
- Never suggest adding fake experience; suggestedAction should be skills section, project, or interview prep only.
- Cap gaps at 25 items; prioritize required skills and responsibilities.
- Mark preferred-only items as medium importance unless critical.

<resume_profile>
${JSON.stringify(resume)}
</resume_profile>

<job_description_profile>
${JSON.stringify(jd)}
</job_description_profile>`,
    },
  ];
}
