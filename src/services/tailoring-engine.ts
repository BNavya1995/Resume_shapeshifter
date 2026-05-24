import { applyGuardrailsToTailoredResume } from "@/lib/guardrails";
import { runPrompt } from "@/lib/llm/run-prompt";
import type {
  JobDescriptionProfile,
  ResumeProfile,
  TailoredResume,
} from "@/lib/schemas";
import { TailoredResumeSchema } from "@/lib/schemas";
import {
  buildBulletRewriterMessages,
  bulletRewriterSchema,
} from "@/prompts/bullet-rewriter";

function alignTailoredStructure(
  resume: ResumeProfile,
  tailored: TailoredResume,
): TailoredResume {
  const tailoredExperience = resume.experience.map((entry, index) => {
    const llmEntry = tailored.tailoredExperience[index];
    const bullets = entry.bullets.map((original, bulletIndex) => {
      const llmBullet = llmEntry?.bullets[bulletIndex];
      if (!llmBullet) {
        return {
          original,
          tailored: original,
          changeReason: "",
          keywordsAddressed: [] as string[],
          confidence: "high" as const,
          riskFlag: "",
        };
      }
      return {
        ...llmBullet,
        original: llmBullet.original || original,
      };
    });

    return {
      company: entry.company,
      title: entry.title,
      bullets,
    };
  });

  const resumeSkillSet = new Set(
    resume.skills.map((s) => s.toLowerCase().trim()),
  );
  const tailoredSkills = tailored.tailoredSkills.filter((skill) =>
    resumeSkillSet.has(skill.toLowerCase().trim()),
  );

  return TailoredResumeSchema.parse({
    tailoredSummary: tailored.tailoredSummary || resume.summary,
    tailoredSkills:
      tailoredSkills.length > 0 ? tailoredSkills : [...resume.skills],
    tailoredExperience,
  });
}

export async function tailorResume(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): Promise<TailoredResume> {
  const result = await runPrompt({
    name: "bullet-rewriter",
    messages: buildBulletRewriterMessages(resume, jd),
    schema: bulletRewriterSchema,
    maxTokens: 8192,
  });

  const aligned = alignTailoredStructure(resume, result.data);
  return applyGuardrailsToTailoredResume(resume, aligned);
}
