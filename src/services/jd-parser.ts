import { MAX_JD_SKILLS } from "@/lib/constants";
import { runPrompt } from "@/lib/llm/run-prompt";
import {
  JobDescriptionProfileSchema,
  type JobDescriptionProfile,
} from "@/lib/schemas";
import {
  buildJdExtractionMessages,
  jdExtractionSchema,
} from "@/prompts/jd-extraction";

function capJdProfile(profile: JobDescriptionProfile): JobDescriptionProfile {
  return JobDescriptionProfileSchema.parse({
    ...profile,
    requiredSkills: profile.requiredSkills.slice(0, MAX_JD_SKILLS),
    preferredSkills: profile.preferredSkills.slice(0, MAX_JD_SKILLS),
    keywords: profile.keywords.slice(0, MAX_JD_SKILLS),
    tools: profile.tools.slice(0, MAX_JD_SKILLS),
  });
}

export async function parseJobDescription(
  jdText: string,
): Promise<JobDescriptionProfile> {
  const result = await runPrompt({
    name: "jd-extraction",
    messages: buildJdExtractionMessages(jdText),
    schema: jdExtractionSchema,
  });

  return capJdProfile(result.data);
}
