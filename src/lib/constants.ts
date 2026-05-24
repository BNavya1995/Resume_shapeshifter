/** Application-wide constants (Phase 0–4). */

export const MIN_RESUME_CHARS = 100;
export const MAX_RESUME_CHARS = 50_000;

export const MIN_JD_CHARS = 50;
export const MAX_JD_CHARS = 30_000;

export const MAX_JD_SKILLS = 40;
export const MAX_GAPS = 25;

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_BODY_BYTES = 1 * 1024 * 1024;

export const STORAGE_VERSION = 1;
export const STORAGE_KEY = "resume-shapeshifter:run";
export const INPUT_DRAFT_KEY = "resume-shapeshifter:input-draft";

export const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
export const LLM_MAX_TOKENS = 4096;
export const LLM_TEMPERATURE = 0.2;
export const LLM_MAX_RETRIES = 2;

export const EXPORT_DISCLAIMER =
  "I have reviewed this tailored resume and confirm that all statements are truthful and accurate. Verify all content before submitting to employers.";

// Phase 5 — abuse protection defaults (in-memory, per instance)
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
export const RATE_LIMIT_ANALYZE_MAX = 50;
export const RATE_LIMIT_TAILOR_MAX = 100;
