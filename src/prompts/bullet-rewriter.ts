import type { ChatMessage } from "@/lib/llm/client";
import type { JobDescriptionProfile, ResumeProfile } from "@/lib/schemas";
import { TailoredResumeLlmSchema } from "@/lib/schemas";
// TailoredResumeLlmSchema is the strict LLM variant (Phase 4)
import { PROMPT_VERSION, TRUTHFULNESS_SYSTEM_PROMPT } from "@/prompts/_system";

export { PROMPT_VERSION };

export const bulletRewriterSchema = TailoredResumeLlmSchema;

export function buildBulletRewriterMessages(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): ChatMessage[] {
  return [
    { role: "system", content: TRUTHFULNESS_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Tailor this resume for the job description. Respond with JSON only.

Schema:
{
  "tailoredSummary": string,
  "tailoredSkills": string[] (reorder existing skills only; do not add new skills),
  "tailoredExperience": [{
    "company": string (must match source),
    "title": string (must match source),
    "bullets": [{
      "original": string,
      "tailored": string,
      "changeReason": string,
      "keywordsAddressed": string[],
      "confidence": "high"|"medium"|"low",
      "riskFlag": string (empty if safe; otherwise brief reason)
    }]
  }]
}

Rules:
- Rewrite bullets to align with JD keywords without inventing tools, metrics, employers, or leadership scope.
- If a bullet needs no change, set tailored equal to original and changeReason to "".
- Set riskFlag if you stretched facts or added unsupported technology/metrics.
- Keep each tailored bullet under 400 characters.

<resume_profile>
${JSON.stringify(resume)}
</resume_profile>

<job_description_profile>
${JSON.stringify(jd)}
</job_description_profile>`,
    },
  ];
}
