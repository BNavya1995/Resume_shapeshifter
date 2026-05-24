import type { JobDescriptionProfile, MatchScore, ResumeProfile } from "@/lib/schemas";

const WEIGHTS = {
  requiredSkill: 0.35,
  preferredSkill: 0.15,
  responsibility: 0.25,
  keyword: 0.15,
  seniority: 0.1,
} as const;

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function uniqueTokens(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    const n = normalizeToken(v);
    if (!n || seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
}

function collectResumeText(resume: ResumeProfile): string {
  const parts: string[] = [
    resume.summary,
    ...resume.skills,
    ...resume.experience.flatMap((e) => [
      e.title,
      e.company,
      ...e.bullets,
    ]),
    ...resume.projects.flatMap((p) => [p.name, p.description, ...p.bullets]),
  ];
  return parts.join("\n").toLowerCase();
}

function coverageScore(
  resumeTokens: Set<string>,
  resumeText: string,
  requirements: string[],
): number {
  const reqs = uniqueTokens(requirements);
  if (reqs.length === 0) return 100;

  let hits = 0;
  for (const req of reqs) {
    if (resumeTokens.has(req) || resumeText.includes(req)) {
      hits += 1;
    }
  }
  return (hits / reqs.length) * 100;
}

function keywordScore(resumeText: string, keywords: string[]): number {
  const keys = uniqueTokens(keywords);
  if (keys.length === 0) return 100;

  let hits = 0;
  for (const kw of keys) {
    if (resumeText.includes(kw)) hits += 1;
  }
  return (hits / keys.length) * 100;
}

const SENIORITY_RANK: Record<string, number> = {
  intern: 0,
  junior: 1,
  entry: 1,
  mid: 2,
  middle: 2,
  senior: 3,
  lead: 4,
  principal: 5,
  staff: 5,
};

function inferResumeSeniority(resume: ResumeProfile): number {
  const titles = resume.experience.map((e) => e.title.toLowerCase()).join(" ");
  if (/\b(principal|staff|lead)\b/.test(titles)) return 4;
  if (/\bsenior\b/.test(titles)) return 3;
  if (/\b(junior|intern|associate)\b/.test(titles)) return 1;
  return 2;
}

function seniorityScore(resume: ResumeProfile, jd: JobDescriptionProfile): number {
  const jdLevel = normalizeToken(jd.seniorityLevel);
  if (!jdLevel) return 75;

  const jdRank =
    Object.entries(SENIORITY_RANK).find(([key]) => jdLevel.includes(key))?.[1] ??
    2;
  const resumeRank = inferResumeSeniority(resume);
  const diff = Math.abs(jdRank - resumeRank);
  return Math.max(0, 100 - diff * 25);
}

function responsibilityAlignmentScore(
  resumeText: string,
  responsibilities: string[],
): number {
  const items = responsibilities.map((r) => r.trim()).filter(Boolean);
  if (items.length === 0) return 75;

  let hits = 0;
  for (const item of items) {
    const words = uniqueTokens(item.split(/\W+/)).filter((w) => w.length > 3);
    if (words.length === 0) continue;
    const matched = words.filter((w) => resumeText.includes(w)).length;
    if (matched / words.length >= 0.35) hits += 1;
  }
  return (hits / items.length) * 100;
}

function listMissingRequired(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): string[] {
  const resumeTokens = new Set(
    uniqueTokens([
      ...resume.skills,
      ...resume.experience.flatMap((e) => [e.title, ...e.bullets]),
    ]),
  );
  const resumeText = collectResumeText(resume);

  return uniqueTokens(jd.requiredSkills).filter(
    (skill) => !resumeTokens.has(skill) && !resumeText.includes(skill),
  );
}

export function computeDeterministicMatchScore(
  resume: ResumeProfile,
  jd: JobDescriptionProfile,
): MatchScore {
  const resumeText = collectResumeText(resume);
  const resumeTokens = new Set(
    uniqueTokens([
      ...resume.skills,
      ...resume.experience.flatMap((e) => [e.title, e.company, ...e.bullets]),
    ]),
  );

  const skillCoverageScore = coverageScore(
    resumeTokens,
    resumeText,
    jd.requiredSkills,
  );
  const preferredCoverage = coverageScore(
    resumeTokens,
    resumeText,
    jd.preferredSkills,
  );
  const responsibilityAlignmentScoreValue = responsibilityAlignmentScore(
    resumeText,
    jd.responsibilities,
  );
  const keywordScoreValue = keywordScore(resumeText, [
    ...jd.keywords,
    ...jd.tools,
  ]);
  const seniorityScoreValue = seniorityScore(resume, jd);

  const overallRaw =
    skillCoverageScore * WEIGHTS.requiredSkill +
    preferredCoverage * WEIGHTS.preferredSkill +
    responsibilityAlignmentScoreValue * WEIGHTS.responsibility +
    keywordScoreValue * WEIGHTS.keyword +
    seniorityScoreValue * WEIGHTS.seniority;

  const criticalMissing = listMissingRequired(resume, jd);
  const penalty = Math.min(25, criticalMissing.length * 5);
  const overallScore = Math.max(0, Math.min(100, overallRaw - penalty));

  return {
    overallScore: Number.isFinite(overallScore) ? overallScore : 0,
    skillCoverageScore: Number.isFinite(skillCoverageScore)
      ? skillCoverageScore
      : 0,
    responsibilityAlignmentScore: Number.isFinite(
      responsibilityAlignmentScoreValue,
    )
      ? responsibilityAlignmentScoreValue
      : 0,
    keywordScore: Number.isFinite(keywordScoreValue) ? keywordScoreValue : 0,
    seniorityScore: Number.isFinite(seniorityScoreValue)
      ? seniorityScoreValue
      : 0,
    criticalMissingRequirements: criticalMissing,
    explanation: "",
  };
}

export function buildDeterministicSummary(score: MatchScore): string {
  return [
    `Overall: ${Math.round(score.overallScore)}`,
    `Required skill coverage: ${Math.round(score.skillCoverageScore)}`,
    `Responsibility alignment: ${Math.round(score.responsibilityAlignmentScore)}`,
    `Keyword alignment: ${Math.round(score.keywordScore)}`,
    `Seniority alignment: ${Math.round(score.seniorityScore)}`,
    `Critical missing: ${score.criticalMissingRequirements.join(", ") || "none"}`,
  ].join("; ");
}

export function mergeMatchScore(
  deterministic: MatchScore,
  llm: { explanation: string; criticalMissingRequirements: string[] },
): MatchScore {
  const mergedCritical = uniqueTokens([
    ...deterministic.criticalMissingRequirements,
    ...llm.criticalMissingRequirements,
  ]).slice(0, 25);

  return {
    ...deterministic,
    criticalMissingRequirements: mergedCritical,
    explanation: llm.explanation || deterministic.explanation,
  };
}
