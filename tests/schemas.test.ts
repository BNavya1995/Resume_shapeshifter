import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  ConfidenceLevelSchema,
  GapAnalysisSchema,
  JobDescriptionProfileLlmSchema,
  JobDescriptionProfileSchema,
  MatchScoreSchema,
  ResumeProfileLlmSchema,
  ResumeProfileSchema,
  TailoredBulletSchema,
  TailoredResumeSchema,
  TailoringRunSchema,
} from "@/lib/schemas";

const fixturesDir = join(process.cwd(), "fixtures");

function loadFixture<T>(name: string): T {
  return JSON.parse(readFileSync(join(fixturesDir, name), "utf-8")) as T;
}

describe("ResumeProfileSchema", () => {
  it("parses realistic sample resume", () => {
    const data = loadFixture("sample-resume.json");
    const result = ResumeProfileSchema.parse(data);
    expect(result.skills).toContain("TypeScript");
    expect(result.experience).toHaveLength(1);
  });

  it("parses minimal resume with empty sections (P0-SCH-01–03)", () => {
    const data = loadFixture("minimal-resume.json");
    const result = ResumeProfileSchema.parse(data);
    expect(result.skills).toEqual([]);
    expect(result.experience).toEqual([]);
  });

  it("supports unicode in contact and company (P0-SCH-11)", () => {
    const result = ResumeProfileSchema.parse({
      contact: { name: "José García" },
      summary: "工程师",
      skills: [],
      experience: [
        {
          company: "Société Générale",
          title: "Engineer",
          startDate: "",
          endDate: "",
          bullets: ["Built APIs"],
        },
      ],
      projects: [],
      education: [],
      certifications: [],
    });
    expect(result.contact.name).toBe("José García");
  });

  it("rejects unknown keys on LLM strict schema (P0-SCH-09)", () => {
    const data = loadFixture("sample-resume.json");
    expect(() =>
      ResumeProfileLlmSchema.parse({ ...data, extraField: true }),
    ).toThrow();
  });
});

describe("JobDescriptionProfileSchema", () => {
  it("parses sample JD", () => {
    const data = loadFixture("sample-jd.json");
    const result = JobDescriptionProfileSchema.parse(data);
    expect(result.jobTitle).toBe("Full Stack Engineer");
  });

  it("strips unknown keys on LLM schema", () => {
    const data = loadFixture("sample-jd.json");
    expect(() =>
      JobDescriptionProfileLlmSchema.parse({ ...data, unknown: 1 }),
    ).toThrow();
  });
});

describe("MatchScoreSchema", () => {
  it("accepts float sub-scores (P0-SCH-08)", () => {
    const result = MatchScoreSchema.parse({
      overallScore: 72.45,
      skillCoverageScore: 80,
      responsibilityAlignmentScore: 65,
      keywordScore: 70,
      seniorityScore: 75,
      criticalMissingRequirements: [],
      explanation: "Good overlap on core stack.",
    });
    expect(result.overallScore).toBe(72.45);
  });

  it("rejects out-of-range scores (P0-SCH-07)", () => {
    expect(() =>
      MatchScoreSchema.parse({
        overallScore: 150,
        skillCoverageScore: 0,
        responsibilityAlignmentScore: 0,
        keywordScore: 0,
        seniorityScore: 0,
        criticalMissingRequirements: [],
        explanation: "",
      }),
    ).toThrow();
  });
});

describe("TailoredResumeSchema", () => {
  it("requires lowercase confidence enum (P0-SCH-06)", () => {
    expect(() =>
      TailoredBulletSchema.parse({
        original: "Did work",
        tailored: "Led work",
        changeReason: "Stronger verb",
        keywordsAddressed: [],
        confidence: "High",
        riskFlag: "",
      }),
    ).toThrow();
  });

  it("accepts valid tailored bullet", () => {
    const bullet = {
      original: "Built APIs",
      tailored: "Built scalable REST APIs",
      changeReason: "JD alignment",
      keywordsAddressed: ["API"],
      confidence: "high" as const,
      riskFlag: "",
    };
    ConfidenceLevelSchema.parse(bullet.confidence);
    expect(TailoredResumeSchema.parse({
      tailoredSummary: "",
      tailoredSkills: [],
      tailoredExperience: [
        { company: "Acme", title: "Engineer", bullets: [bullet] },
      ],
    })).toBeDefined();
  });
});

describe("GapAnalysisSchema", () => {
  it("defaults canSafelyAdd to false", () => {
    const result = GapAnalysisSchema.parse({
      gaps: [
        {
          name: "AWS",
          importance: "high",
          jdEvidence: "AWS required",
          resumeEvidence: "",
          suggestedAction: "Add if you have experience",
        },
      ],
    });
    expect(result.gaps[0].canSafelyAdd).toBe(false);
  });
});

describe("sample-tailoring-run fixture", () => {
  it("parses full mock tailoring run JSON", () => {
    const data = loadFixture("sample-tailoring-run.json");
    const run = TailoringRunSchema.parse(data);
    expect(run.status).toBe("tailored");
    expect(run.tailored?.tailoredExperience[0]?.bullets.length).toBeGreaterThan(
      0,
    );
  });
});

describe("TailoringRunSchema", () => {
  it("parses a full tailoring run", () => {
    const resume = ResumeProfileSchema.parse(loadFixture("sample-resume.json"));
    const jd = JobDescriptionProfileSchema.parse(loadFixture("sample-jd.json"));

    const run = TailoringRunSchema.parse({
      id: "550e8400-e29b-41d4-a716-446655440000",
      createdAt: new Date().toISOString(),
      status: "analyzed",
      resumeSource: resume,
      jdSource: jd,
      matchBefore: {
        overallScore: 62,
        skillCoverageScore: 70,
        responsibilityAlignmentScore: 55,
        keywordScore: 60,
        seniorityScore: 65,
        criticalMissingRequirements: ["AWS"],
        explanation: "Partial match.",
      },
    });

    expect(run.status).toBe("analyzed");
  });

  it("rejects invalid status (P0-SCH-13)", () => {
    expect(() =>
      TailoringRunSchema.parse({
        id: "550e8400-e29b-41d4-a716-446655440000",
        createdAt: new Date().toISOString(),
        status: "done",
        resumeSource: loadFixture("minimal-resume.json"),
        jdSource: loadFixture("sample-jd.json"),
      }),
    ).toThrow();
  });
});
