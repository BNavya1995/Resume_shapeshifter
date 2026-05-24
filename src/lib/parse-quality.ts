export type ParseQuality = "high" | "low";

export interface ParseQualityResult {
  quality: ParseQuality;
  reason?: string;
}

/** Heuristic for garbled PDF/DOCX text (P4-FL-03, §4.4.3). */
export function assessParseQuality(text: string): ParseQualityResult {
  const trimmed = text.trim();
  if (trimmed.length < 50) {
    return { quality: "low", reason: "Very little text was extracted." };
  }

  const alphanumeric = (trimmed.match(/[a-zA-Z0-9]/g) ?? []).length;
  const ratio = alphanumeric / trimmed.length;
  if (ratio < 0.5) {
    return {
      quality: "low",
      reason: "Extracted text has unusual formatting (possible column/table issues).",
    };
  }

  const words = trimmed.split(/\s+/);
  const singleCharWords = words.filter((w) => w.length === 1).length;
  if (words.length > 20 && singleCharWords / words.length > 0.25) {
    return {
      quality: "low",
      reason: "Text may be out of order (many single-character tokens).",
    };
  }

  return { quality: "high" };
}
