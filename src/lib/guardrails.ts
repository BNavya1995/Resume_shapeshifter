import type { ResumeProfile, TailoredBullet, TailoredResume } from "@/lib/schemas";

/** Words that should not trigger entity-diff false positives (P4-EN-04). */
const GENERIC_WORDS = new Set(
  [
    "a",
    "an",
    "the",
    "and",
    "or",
    "for",
    "to",
    "of",
    "in",
    "on",
    "at",
    "by",
    "with",
    "from",
    "as",
    "is",
    "was",
    "were",
    "be",
    "been",
    "being",
    "have",
    "has",
    "had",
    "do",
    "does",
    "did",
    "will",
    "would",
    "can",
    "could",
    "may",
    "might",
    "must",
    "shall",
    "should",
    "i",
    "we",
    "you",
    "they",
    "it",
    "this",
    "that",
    "these",
    "those",
    "team",
    "teams",
    "manager",
    "management",
    "work",
    "worked",
    "working",
    "using",
    "used",
    "use",
    "new",
    "all",
    "across",
    "through",
    "via",
    "per",
    "year",
    "years",
    "month",
    "months",
    "day",
    "days",
    "time",
    "times",
    "role",
    "roles",
    "company",
    "companies",
    "project",
    "projects",
    "experience",
    "skills",
    "software",
    "application",
    "applications",
    "system",
    "systems",
    "data",
    "web",
    "app",
    "apps",
    "api",
    "apis",
    "end",
    "full",
    "stack",
    "based",
    "including",
    "including",
    "within",
    "between",
    "into",
    "over",
    "under",
    "about",
    "more",
    "less",
    "than",
    "other",
    "such",
    "also",
    "contributed",
    "contribute",
    "assisted",
    "assist",
    "helped",
    "help",
    "built",
    "build",
    "developed",
    "develop",
    "designed",
    "design",
    "implemented",
    "implement",
    "not",
    "no",
    "yes",
    "our",
    "their",
    "your",
    "my",
    "his",
    "her",
    "its",
  ].map((w) => w.toLowerCase()),
);

const TECH_ALIASES: Record<string, string[]> = {
  react: ["react.js", "reactjs"],
  node: ["node.js", "nodejs"],
  javascript: ["js"],
  typescript: ["ts"],
  kubernetes: ["k8s"],
  postgres: ["postgresql"],
  mongo: ["mongodb"],
};

const LEADERSHIP_STRONG =
  /\b(led|lead|leading|owned|managed|directed|spearheaded|headed|supervised|mentored)\b/i;
const LEADERSHIP_WEAK =
  /\b(assisted|supported|helped|participated|contributed|collaborated|co-led|co led)\b/i;
const SENIORITY_INFLATION = /\b(senior|principal|staff|director|vp|vice president)\b/i;

const PERCENT_RE = /\b\d+(?:\.\d+)?\s*%/g;
const CURRENCY_RE = /[$€£]\s*\d+(?:[,.]\d+)*|\b\d+(?:[,.]\d+)*\s*(?:USD|EUR|GBP|dollars?)\b/gi;
const VAGUE_SCALE_RE = /\b(millions?|billions?|thousands?)\b/i;
const YEAR_RE = /\b(19|20)\d{2}\b/g;

function normalizeToken(token: string): string {
  return token
    .toLowerCase()
    .replace(/[^\w+#/.\-]/g, "")
    .trim();
}

function extractNumbers(text: string): Set<string> {
  const nums = text.match(/\d+(?:\.\d+)?/g) ?? [];
  return new Set(nums);
}

function extractEntityCandidates(text: string): string[] {
  const raw =
    text.match(
      /\b[A-Z][a-zA-Z0-9+#/.\-]*(?:\s+[A-Z][a-zA-Z0-9+#/.\-]*){0,2}\b|\b[a-z]+\d+[a-z0-9]*\b|\b\d+[a-z]+\b/g,
    ) ?? [];

  const tokens: string[] = [];
  for (const part of raw) {
    const normalized = normalizeToken(part);
    if (normalized.length < 2) continue;
    if (GENERIC_WORDS.has(normalized)) continue;
    tokens.push(normalized);
  }

  // Also split slash compounds: CI/CD -> ci, cd
  for (const part of text.split(/\s+/)) {
    if (part.includes("/")) {
      for (const sub of part.split("/")) {
        const n = normalizeToken(sub);
        if (n.length >= 2 && !GENERIC_WORDS.has(n)) tokens.push(n);
      }
    }
  }

  return tokens;
}

function isKnownInVocabulary(token: string, vocabulary: Set<string>): boolean {
  if (vocabulary.has(token)) return true;

  for (const [canonical, aliases] of Object.entries(TECH_ALIASES)) {
    const all = [canonical, ...aliases];
    if (all.includes(token)) {
      return all.some((a) => vocabulary.has(a));
    }
  }

  // Substring match for compound tech (e.g. "postgresql" contains "postgres")
  for (const vocab of vocabulary) {
    if (vocab.length >= 4 && (token.includes(vocab) || vocab.includes(token))) {
      return true;
    }
  }

  return false;
}

/** Build resume vocabulary for entity checks (skills, employers, bullets, summary). */
export function buildResumeVocabulary(resume: ResumeProfile): Set<string> {
  const vocab = new Set<string>();

  const addText = (text: string) => {
    for (const token of extractEntityCandidates(text)) {
      vocab.add(token);
    }
    for (const word of text.toLowerCase().split(/\W+/)) {
      const n = normalizeToken(word);
      if (n.length >= 2) vocab.add(n);
    }
  };

  addText(resume.summary);
  for (const skill of resume.skills) addText(skill);
  for (const entry of resume.experience) {
    addText(entry.company);
    addText(entry.title);
    for (const bullet of entry.bullets) addText(bullet);
  }
  for (const project of resume.projects) {
    addText(project.name);
    addText(project.description);
    for (const bullet of project.bullets) addText(bullet);
  }

  return vocab;
}

export function detectNewEntities(
  original: string,
  tailored: string,
  resumeVocabulary: Set<string>,
): string | null {
  const originalTokens = new Set(extractEntityCandidates(original));
  const tailoredCandidates = extractEntityCandidates(tailored);

  const novel: string[] = [];
  for (const token of tailoredCandidates) {
    if (originalTokens.has(token)) continue;
    if (isKnownInVocabulary(token, resumeVocabulary)) continue;
    if (!novel.includes(token)) novel.push(token);
  }

  if (novel.length === 0) return null;
  return `Possible new terms not in source resume: ${novel.slice(0, 5).join(", ")}`;
}

export function detectNewMetrics(original: string, tailored: string): string | null {
  const originalNums = extractNumbers(original);
  const flags: string[] = [];

  const tailoredPercents: string[] = tailored.match(PERCENT_RE) ?? [];
  const originalPercents: string[] = original.match(PERCENT_RE) ?? [];
  for (const p of tailoredPercents) {
    if (!originalPercents.includes(p)) {
      flags.push(`New percentage: ${p}`);
      break;
    }
  }

  const tailoredCurrency: string[] = tailored.match(CURRENCY_RE) ?? [];
  const originalCurrency: string[] = original.match(CURRENCY_RE) ?? [];
  for (const c of tailoredCurrency) {
    if (!originalCurrency.some((o) => o.toLowerCase() === c.toLowerCase())) {
      flags.push(`New monetary figure: ${c}`);
      break;
    }
  }

  if (VAGUE_SCALE_RE.test(tailored) && !VAGUE_SCALE_RE.test(original)) {
    flags.push("Vague scale language (e.g. millions/billions) added");
  }

  const tailoredYears: string[] = tailored.match(YEAR_RE) ?? [];
  const originalYears: string[] = original.match(YEAR_RE) ?? [];
  for (const y of tailoredYears) {
    if (!originalYears.includes(y)) {
      flags.push(`New year reference: ${y}`);
      break;
    }
  }

  // New standalone numbers not present in original
  for (const num of extractNumbers(tailored)) {
    if (!originalNums.has(num) && num.length >= 2) {
      flags.push(`New numeric claim: ${num}`);
      break;
    }
  }

  return flags.length > 0 ? flags.join("; ") : null;
}

export function detectSeniorityDrift(
  original: string,
  tailored: string,
): string | null {
  const flags: string[] = [];

  if (LEADERSHIP_WEAK.test(original) && LEADERSHIP_STRONG.test(tailored)) {
    if (!LEADERSHIP_STRONG.test(original)) {
      flags.push("Leadership scope may be inflated (e.g. assisted → led)");
    }
  }

  if (/\bco-?led\b/i.test(original) && /\bled\b/i.test(tailored) && !/\bco-?led\b/i.test(tailored)) {
    flags.push("Shared credit (co-led) may have been removed");
  }

  if (!SENIORITY_INFLATION.test(original) && SENIORITY_INFLATION.test(tailored)) {
    flags.push("Seniority language added (e.g. senior/principal)");
  }

  return flags.length > 0 ? flags.join("; ") : null;
}

export function mergeRiskFlags(...parts: (string | null | undefined)[]): string {
  return parts
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p))
    .join("; ");
}

export function evaluateBulletRisks(
  original: string,
  tailored: string,
  resumeVocabulary: Set<string>,
  existingRiskFlag?: string,
): string {
  return mergeRiskFlags(
    existingRiskFlag,
    detectNewEntities(original, tailored, resumeVocabulary),
    detectNewMetrics(original, tailored),
    detectSeniorityDrift(original, tailored),
  );
}

export function applyGuardrailsToTailoredResume(
  resume: ResumeProfile,
  tailored: TailoredResume,
): TailoredResume {
  const vocabulary = buildResumeVocabulary(resume);

  const tailoredExperience = tailored.tailoredExperience.map((entry) => ({
    ...entry,
    bullets: entry.bullets.map((bullet) => ({
      ...bullet,
      riskFlag: evaluateBulletRisks(
        bullet.original,
        bullet.tailored,
        vocabulary,
        bullet.riskFlag,
      ),
    })),
  }));

  return {
    ...tailored,
    tailoredExperience,
  };
}

export function getBulletId(jobIndex: number, bulletIndex: number): string {
  return `job-${jobIndex}-bullet-${bulletIndex}`;
}

export function listBulletsNeedingReview(tailored: TailoredResume): string[] {
  const ids: string[] = [];
  tailored.tailoredExperience.forEach((job, jobIndex) => {
    job.bullets.forEach((bullet, bulletIndex) => {
      if (needsReview(bullet)) {
        ids.push(getBulletId(jobIndex, bulletIndex));
      }
    });
  });
  return ids;
}

export function needsReview(bullet: TailoredBullet): boolean {
  return (
    Boolean(bullet.riskFlag?.trim()) ||
    bullet.confidence === "low" ||
    bullet.confidence === "medium"
  );
}

export function isHighRisk(bullet: TailoredBullet): boolean {
  return Boolean(bullet.riskFlag?.trim()) || bullet.confidence === "low";
}

export function getUnconfirmedHighRiskBulletIds(
  tailored: TailoredResume,
  userConfirmations: Record<string, boolean> = {},
): string[] {
  const ids: string[] = [];
  tailored.tailoredExperience.forEach((job, jobIndex) => {
    job.bullets.forEach((bullet, bulletIndex) => {
      if (!isHighRisk(bullet)) return;
      const id = getBulletId(jobIndex, bulletIndex);
      if (!userConfirmations[id]) ids.push(id);
    });
  });
  return ids;
}
