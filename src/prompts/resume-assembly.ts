import type { ChatMessage } from "@/lib/llm/client";
import type { TailoredResume } from "@/lib/schemas";
import { z } from "zod";
import { PROMPT_VERSION, TRUTHFULNESS_SYSTEM_PROMPT } from "@/prompts/_system";

export { PROMPT_VERSION };

export const resumeAssemblySchema = z
  .object({
    sections: z.object({
      summary: z.string(),
      skills: z.string(),
      experience: z.string(),
    }),
  })
  .strict();

export function buildResumeAssemblyMessages(
  tailored: TailoredResume,
): ChatMessage[] {
  return [
    { role: "system", content: TRUTHFULNESS_SYSTEM_PROMPT },
    {
      role: "user",
      content: `Format the tailored resume as plain-text sections for PDF export. Respond with JSON only.

Schema: { sections: { summary: string, skills: string, experience: string } }

<tailored_resume>
${JSON.stringify(tailored)}
</tailored_resume>`,
    },
  ];
}
