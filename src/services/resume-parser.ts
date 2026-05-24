import { runPrompt } from "@/lib/llm/run-prompt";
import { splitResumeSections } from "@/lib/resume-heuristics";
import {
  ResumeProfileSchema,
  type ResumeProfile,
} from "@/lib/schemas";
import {
  buildResumeParserMessages,
  resumeParserSchema,
} from "@/prompts/resume-parser";

export async function parseResume(resumeText: string): Promise<ResumeProfile> {
  const sectionHints = splitResumeSections(resumeText);

  const result = await runPrompt({
    name: "resume-parser",
    messages: buildResumeParserMessages(resumeText, sectionHints),
    schema: resumeParserSchema,
    maxTokens: 8192,
  });

  return ResumeProfileSchema.parse(result.data);
}
