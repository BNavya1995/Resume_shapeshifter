import { describe, expect, it } from "vitest";

import {
  computeDeterministicMatchScore,
  mergeMatchScore,
} from "@/lib/scoring";
import type { JobDescriptionProfile, ResumeProfile } from "@/lib/schemas";

const resume: ResumeProfile = {
  contact: {},
  summary: "Full stack engineer with React and Node experience.",
  skills: ["TypeScript", "React", "Node.js"],
  experience: [
    {
      company: "Acme",
      title: "Software Engineer",
      startDate: "2022",
      endDate: "Present",
      bullets: ["Built REST APIs with Node.js"],
    },
  ],
  projects: [],
  education: [],
  certifications: [],
};

const jd: JobDescriptionProfile = {
  jobTitle: "Full Stack Engineer",
  company: "Example",
  requiredSkills: ["TypeScript", "React", "Node.js"],
  preferredSkills: ["AWS"],
  responsibilities: ["Build scalable web applications"],
  qualifications: [],
  tools: ["Git"],
  keywords: ["API", "frontend"],
  seniorityLevel: "mid",
  domainSignals: [],
};

describe("computeDeterministicMatchScore", () => {
  it("returns finite scores (P2-SC-01)", () => {
    const score = computeDeterministicMatchScore(resume, jd);
    expect(Number.isFinite(score.overallScore)).toBe(true);
    expect(Number.isNaN(score.skillCoverageScore)).toBe(false);
    expect(score.overallScore).toBeGreaterThanOrEqual(0);
    expect(score.overallScore).toBeLessThanOrEqual(100);
  });

  it("flags missing required skills", () => {
    const score = computeDeterministicMatchScore(resume, {
      ...jd,
      requiredSkills: ["TypeScript", "Rust"],
    });
    expect(score.criticalMissingRequirements).toContain("rust");
  });

  it("mergeMatchScore keeps deterministic numbers (P2-SC-04)", () => {
    const deterministic = computeDeterministicMatchScore(resume, jd);
    const merged = mergeMatchScore(deterministic, {
      explanation: "Strong TypeScript overlap.",
      criticalMissingRequirements: ["AWS"],
    });
    expect(merged.overallScore).toBe(deterministic.overallScore);
    expect(merged.explanation).toContain("Strong");
    expect(merged.criticalMissingRequirements).toContain("aws");
  });
});
