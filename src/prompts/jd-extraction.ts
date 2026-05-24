import type { ChatMessage } from "@/lib/llm/client";
import { JobDescriptionProfileLlmSchema } from "@/lib/schemas";
import { PROMPT_VERSION, TRUTHFULNESS_SYSTEM_PROMPT } from "@/prompts/_system";

export { PROMPT_VERSION };

export const jdExtractionSchema = JobDescriptionProfileLlmSchema;

export function buildJdExtractionMessages(jdText: string): ChatMessage[] {
  return [
    { role: "system", content: TRUTHFULNESS_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Extract a structured job description profile from the text below. Respond with JSON only.

Schema fields:
- jobTitle, company (string; empty if unknown)
- requiredSkills, preferredSkills, responsibilities, qualifications, tools, keywords, domainSignals (string arrays)
- seniorityLevel (e.g. junior, mid, senior, lead, or empty)

Ignore EEO/legal boilerplate at the end. Cap each skills array at 50 items.

<job_description>
${jdText}
</job_description>`,
    },
  ];
}
