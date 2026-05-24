import { z } from "zod";

/** Shared enums */
export const ConfidenceLevelSchema = z.enum(["high", "medium", "low"]);
export const ImportanceLevelSchema = z.enum(["high", "medium", "low"]);

function normalizeEnum(value: unknown): unknown {
  return typeof value === "string" ? value.toLowerCase().trim() : value;
}

export const ConfidenceLevelLlmSchema = z.preprocess(
  normalizeEnum,
  ConfidenceLevelSchema,
);

export const ImportanceLevelLlmSchema = z.preprocess((value) => {
  const normalized = normalizeEnum(value);
  if (normalized === "critical") return "high";
  return normalized;
}, ImportanceLevelSchema);
export const TailoringRunStatusSchema = z.enum([
  "draft",
  "analyzed",
  "tailored",
  "exported",
]);

/** Score 0–100 (floats allowed; UI rounds) */
const scoreField = z.number().min(0).max(100);

export const ContactSchema = z.record(z.string(), z.string()).default({});

export const ExperienceEntrySchema = z.object({
  company: z.string().default(""),
  title: z.string().default(""),
  startDate: z.string().default(""),
  endDate: z.string().default(""),
  bullets: z.array(z.string().max(2000)).default([]),
});

export const ProjectEntrySchema = z.object({
  name: z.string().default(""),
  description: z.string().default(""),
  bullets: z.array(z.string().max(2000)).default([]),
});

export const EducationEntrySchema = z.object({
  institution: z.string().default(""),
  degree: z.string().default(""),
  endDate: z.string().default(""),
});

export const CertificationEntrySchema = z.object({
  name: z.string().default(""),
  issuer: z.string().default(""),
  date: z.string().default(""),
});

export const ResumeProfileSchema = z.object({
  contact: ContactSchema,
  summary: z.string().default(""),
  skills: z.array(z.string()).default([]),
  experience: z.array(ExperienceEntrySchema).default([]),
  projects: z.array(ProjectEntrySchema).default([]),
  education: z.array(EducationEntrySchema).default([]),
  certifications: z.array(CertificationEntrySchema).default([]),
});

/** Stricter variant for LLM responses — strips unknown keys */
export const ResumeProfileLlmSchema = ResumeProfileSchema.strict();

export const JobDescriptionProfileSchema = z.object({
  jobTitle: z.string().default(""),
  company: z.string().default(""),
  requiredSkills: z.array(z.string()).default([]),
  preferredSkills: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
  qualifications: z.array(z.string()).default([]),
  tools: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  seniorityLevel: z.string().default(""),
  domainSignals: z.array(z.string()).default([]),
});

export const JobDescriptionProfileLlmSchema =
  JobDescriptionProfileSchema.strict();

export const MatchScoreSchema = z.object({
  overallScore: scoreField,
  skillCoverageScore: scoreField,
  responsibilityAlignmentScore: scoreField,
  keywordScore: scoreField,
  seniorityScore: scoreField,
  criticalMissingRequirements: z.array(z.string()).default([]),
  explanation: z.string().default(""),
});

export const MatchScoreLlmSchema = MatchScoreSchema.strict();

/** LLM-only fields merged into deterministic MatchScore */
export const MatchScoreExplanationLlmSchema = z
  .object({
    explanation: z.string().default(""),
    criticalMissingRequirements: z.array(z.string()).max(25).default([]),
  })
  .strict();

export const TailoredBulletSchema = z.object({
  original: z.string().min(1),
  tailored: z.string().min(1).max(2000),
  changeReason: z.string().default(""),
  keywordsAddressed: z.array(z.string()).default([]),
  confidence: ConfidenceLevelSchema,
  riskFlag: z.string().default(""),
});

export const TailoredExperienceEntrySchema = z.object({
  company: z.string().default(""),
  title: z.string().default(""),
  bullets: z.array(TailoredBulletSchema).default([]),
});

export const TailoredResumeSchema = z.object({
  tailoredSummary: z.string().default(""),
  tailoredSkills: z.array(z.string()).default([]),
  tailoredExperience: z.array(TailoredExperienceEntrySchema).default([]),
});

export const TailoredBulletLlmSchema = z
  .object({
    original: z.string().min(1).max(2000),
    tailored: z.string().min(1).max(500),
    changeReason: z.string().max(500).default(""),
    keywordsAddressed: z.array(z.string().max(100)).max(20).default([]),
    confidence: ConfidenceLevelLlmSchema,
    riskFlag: z.string().max(300).default(""),
  })
  .strict();

export const TailoredExperienceEntryLlmSchema = z
  .object({
    company: z.string().max(200).default(""),
    title: z.string().max(200).default(""),
    bullets: z.array(TailoredBulletLlmSchema).max(50).default([]),
  })
  .strict();

export const TailoredResumeLlmSchema = z
  .object({
    tailoredSummary: z.string().max(2000).default(""),
    tailoredSkills: z.array(z.string().max(100)).max(100).default([]),
    tailoredExperience: z.array(TailoredExperienceEntryLlmSchema).max(30).default([]),
  })
  .strict();

export const ResumeGapLlmSchema = z
  .object({
    name: z.string().min(1).max(200),
    importance: ImportanceLevelLlmSchema,
    jdEvidence: z.string().max(500).default(""),
    resumeEvidence: z.string().max(500).default(""),
    suggestedAction: z.string().max(500).default(""),
    canSafelyAdd: z.literal(false).default(false),
  })
  .strict();

export const GapAnalysisLlmSchema = z
  .object({
    gaps: z.array(ResumeGapLlmSchema).max(50).default([]),
  })
  .strict();

export const ResumeGapSchema = z.object({
  name: z.string().min(1),
  importance: ImportanceLevelSchema,
  jdEvidence: z.string().default(""),
  resumeEvidence: z.string().default(""),
  suggestedAction: z.string().default(""),
  canSafelyAdd: z.literal(false).default(false),
});

export const GapAnalysisSchema = z.object({
  gaps: z.array(ResumeGapSchema).default([]),
});

export const ExportArtifactsSchema = z.object({
  tailoredPdfUrl: z.string().url().optional(),
  comparisonPdfUrl: z.string().url().optional(),
});

export const TailoringRunSchema = z.object({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
  status: TailoringRunStatusSchema,
  resumeSource: ResumeProfileSchema,
  jdSource: JobDescriptionProfileSchema,
  matchBefore: MatchScoreSchema.optional(),
  matchAfter: MatchScoreSchema.optional(),
  tailored: TailoredResumeSchema.optional(),
  gaps: GapAnalysisSchema.optional(),
  userConfirmations: z.record(z.string(), z.boolean()).optional(),
  exportArtifacts: ExportArtifactsSchema.optional(),
});

/** API request / response shapes */
export const TextDocumentInputSchema = z.object({
  type: z.literal("text"),
  content: z.string(),
});

export const AnalyzeRequestSchema = z.object({
  resume: TextDocumentInputSchema,
  jobDescription: TextDocumentInputSchema,
  runId: z.string().uuid().optional(),
});

export const TailorRequestSchema = z.object({
  runId: z.string().uuid(),
  /** Client snapshot when server store is unavailable (serverless). */
  run: TailoringRunSchema.optional(),
});

export const ExportRequestSchema = z.object({
  runId: z.string().uuid(),
  run: TailoringRunSchema.optional(),
  userConfirmations: z.record(z.string(), z.boolean()).optional(),
});

export const ConfirmationsRequestSchema = z.object({
  confirmations: z.record(z.string(), z.boolean()),
  run: TailoringRunSchema.optional(),
});

export const ParseDocumentResponseSchema = z.object({
  text: z.string(),
  parseQuality: z.enum(["high", "low"]),
  parseQualityReason: z.string().optional(),
});

export const PdfFileSchema = z.object({
  filename: z.string(),
  contentType: z.literal("application/pdf"),
  base64: z.string(),
});

export const ExportResponseSchema = z.object({
  run: TailoringRunSchema,
  tailoredPdf: PdfFileSchema,
  comparisonPdf: PdfFileSchema,
});

export const HealthResponseSchema = z.object({
  ok: z.literal(true),
  llmConfigured: z.boolean().optional(),
});

export const TailoringRunResponseSchema = z.object({
  run: TailoringRunSchema,
});

export const ApiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;
export type ImportanceLevel = z.infer<typeof ImportanceLevelSchema>;
export type TailoringRunStatus = z.infer<typeof TailoringRunStatusSchema>;
export type ResumeProfile = z.infer<typeof ResumeProfileSchema>;
export type JobDescriptionProfile = z.infer<typeof JobDescriptionProfileSchema>;
export type MatchScore = z.infer<typeof MatchScoreSchema>;
export type MatchScoreExplanation = z.infer<
  typeof MatchScoreExplanationLlmSchema
>;
export type TailoredBullet = z.infer<typeof TailoredBulletSchema>;
export type TailoredResume = z.infer<typeof TailoredResumeSchema>;
export type ResumeGap = z.infer<typeof ResumeGapSchema>;
export type GapAnalysis = z.infer<typeof GapAnalysisSchema>;
export type TailoringRun = z.infer<typeof TailoringRunSchema>;
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
export type TailorRequest = z.infer<typeof TailorRequestSchema>;
export type ExportRequest = z.infer<typeof ExportRequestSchema>;
export type ExportResponse = z.infer<typeof ExportResponseSchema>;
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;
export type TailoringRunResponse = z.infer<typeof TailoringRunResponseSchema>;
