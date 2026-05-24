import type { ChatMessage } from "@/lib/llm/client";
import { ResumeProfileLlmSchema } from "@/lib/schemas";
import { PROMPT_VERSION, TRUTHFULNESS_SYSTEM_PROMPT } from "@/prompts/_system";

export { PROMPT_VERSION };

export const resumeParserSchema = ResumeProfileLlmSchema;

export function buildResumeParserMessages(
  resumeText: string,
  sectionHints?: string,
): ChatMessage[] {
  const hintsBlock = sectionHints
    ? `\nHeuristic section hints (may be imperfect):\n${sectionHints}\n`
    : "";

  return [
    { role: "system", content: TRUTHFULNESS_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Parse the resume below into structured JSON. Do not invent jobs, skills, or credentials. Preserve bullet boundaries. Respond with JSON only.

Schema:
- contact: object of string key-value pairs (name, email, phone, location, etc.)
- summary: string
- skills: string[]
- experience: array of { company, title, startDate, endDate, bullets[] }
- projects: array of { name, description, bullets[] }
- education: array of { institution, degree, endDate }
- certifications: array of { name, issuer, date }
${hintsBlock}
<resume>
${resumeText}
</resume>`,
    },
  ];
}
