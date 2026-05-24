import { describe, expect, it } from "vitest";

import { assertExportAllowed } from "@/lib/export-guards";
import { AppError } from "@/lib/errors";
import type { TailoredResume } from "@/lib/schemas";

const tailored: TailoredResume = {
  tailoredSummary: "Summary",
  tailoredSkills: [],
  tailoredExperience: [
    {
      company: "Acme",
      title: "Engineer",
      bullets: [
        {
          original: "Helped with APIs.",
          tailored: "Led enterprise APIs with Rust.",
          changeReason: "",
          keywordsAddressed: [],
          confidence: "low",
          riskFlag: "New technology",
        },
      ],
    },
  ],
};

describe("assertExportAllowed", () => {
  it("allows export in loose mode by default", () => {
    const prev = process.env.STRICT_EXPORT;
    process.env.STRICT_EXPORT = "false";
    expect(() =>
      assertExportAllowed({
        id: "550e8400-e29b-41d4-a716-446655440099",
        createdAt: new Date().toISOString(),
        status: "tailored",
        resumeSource: {
          contact: {},
          summary: "",
          skills: [],
          experience: [],
          projects: [],
          education: [],
          certifications: [],
        },
        jdSource: {
          jobTitle: "",
          company: "",
          requiredSkills: [],
          preferredSkills: [],
          responsibilities: [],
          qualifications: [],
          tools: [],
          keywords: [],
          seniorityLevel: "",
          domainSignals: [],
        },
        tailored,
      }),
    ).not.toThrow();
    process.env.STRICT_EXPORT = prev;
  });

  it("blocks unconfirmed high-risk in strict mode", () => {
    const prev = process.env.STRICT_EXPORT;
    process.env.STRICT_EXPORT = "true";
    expect(() =>
      assertExportAllowed({
        id: "550e8400-e29b-41d4-a716-446655440099",
        createdAt: new Date().toISOString(),
        status: "tailored",
        resumeSource: {
          contact: {},
          summary: "",
          skills: [],
          experience: [],
          projects: [],
          education: [],
          certifications: [],
        },
        jdSource: {
          jobTitle: "",
          company: "",
          requiredSkills: [],
          preferredSkills: [],
          responsibilities: [],
          qualifications: [],
          tools: [],
          keywords: [],
          seniorityLevel: "",
          domainSignals: [],
        },
        tailored,
        userConfirmations: {},
      }),
    ).toThrow(AppError);
    process.env.STRICT_EXPORT = prev;
  });
});
