import { describe, expect, it } from "vitest";

import {
  applyGuardrailsToTailoredResume,
  buildResumeVocabulary,
  detectNewEntities,
  detectNewMetrics,
  detectSeniorityDrift,
  evaluateBulletRisks,
  needsReview,
} from "@/lib/guardrails";
import type { ResumeProfile, TailoredResume } from "@/lib/schemas";

const resume: ResumeProfile = {
  contact: { name: "Alex" },
  summary: "Engineer with React and Node.js experience.",
  skills: ["TypeScript", "React", "Node.js"],
  experience: [
    {
      company: "Acme Corp",
      title: "Software Engineer",
      startDate: "2022",
      endDate: "Present",
      bullets: [
        "Assisted with REST APIs using Node.js and PostgreSQL.",
      ],
    },
  ],
  projects: [],
  education: [],
  certifications: [],
};

describe("detectNewMetrics", () => {
  it("flags new percentage (P4-MT-01)", () => {
    const flag = detectNewMetrics(
      "Improved performance.",
      "Improved performance by 40%.",
    );
    expect(flag).toMatch(/percentage|40%/i);
  });

  it("does not flag reordered numbers (P4-MT-02)", () => {
    const flag = detectNewMetrics(
      "Served 5 users daily",
      "Daily users: 5",
    );
    expect(flag).toBeNull();
  });
});

describe("detectSeniorityDrift", () => {
  it("flags assisted → led (P4-SD-01)", () => {
    const flag = detectSeniorityDrift(
      "Assisted the team with deployments.",
      "Led deployments across production systems.",
    );
    expect(flag).toMatch(/inflated|led/i);
  });

  it("does not flag when led was already present (P4-SD-04)", () => {
    const flag = detectSeniorityDrift(
      "Led a team of 3 engineers.",
      "Led a cross-functional team of 3 engineers.",
    );
    expect(flag).toBeNull();
  });
});

describe("detectNewEntities", () => {
  it("allows case-insensitive known tech (P4-EN-01)", () => {
    const vocab = buildResumeVocabulary(resume);
    const flag = detectNewEntities(
      "Built apps with react",
      "Built apps with React",
      vocab,
    );
    expect(flag).toBeNull();
  });

  it("flags new tool not in resume (P4-EN-03)", () => {
    const vocab = buildResumeVocabulary(resume);
    const flag = detectNewEntities(
      "Built APIs with Node.js.",
      "Built APIs with Node.js and Rust.",
      vocab,
    );
    expect(flag).toMatch(/rust/i);
  });
});

describe("applyGuardrailsToTailoredResume", () => {
  it("sets riskFlag on risky rewrite", () => {
    const tailored: TailoredResume = {
      tailoredSummary: resume.summary,
      tailoredSkills: resume.skills,
      tailoredExperience: [
        {
          company: "Acme Corp",
          title: "Software Engineer",
          bullets: [
            {
              original: "Assisted with REST APIs using Node.js.",
              tailored:
                "Led enterprise-wide Rust microservices improving throughput by 40%.",
              changeReason: "test",
              keywordsAddressed: [],
              confidence: "high",
              riskFlag: "",
            },
          ],
        },
      ],
    };

    const result = applyGuardrailsToTailoredResume(resume, tailored);
    const bullet = result.tailoredExperience[0].bullets[0];
    expect(bullet.riskFlag.length).toBeGreaterThan(0);
    expect(needsReview(bullet)).toBe(true);
  });

  it("keeps safe rewrite without riskFlag", () => {
    const tailored: TailoredResume = {
      tailoredSummary: resume.summary,
      tailoredSkills: resume.skills,
      tailoredExperience: [
        {
          company: "Acme Corp",
          title: "Software Engineer",
          bullets: [
            {
              original: "Assisted with REST APIs using Node.js.",
              tailored: "Contributed to REST APIs using Node.js and React.",
              changeReason: "",
              keywordsAddressed: ["react"],
              confidence: "high",
              riskFlag: "",
            },
          ],
        },
      ],
    };

    const result = applyGuardrailsToTailoredResume(resume, tailored);
    expect(result.tailoredExperience[0].bullets[0].riskFlag).toBe("");
  });
});

describe("evaluateBulletRisks", () => {
  it("merges LLM risk with automated checks", () => {
    const vocab = buildResumeVocabulary(resume);
    const flag = evaluateBulletRisks(
      "Worked on APIs.",
      "Worked on APIs with Kubernetes.",
      vocab,
      "LLM noted concern",
    );
    expect(flag).toContain("LLM noted concern");
    expect(flag.toLowerCase()).toMatch(/kubernetes/);
  });
});
