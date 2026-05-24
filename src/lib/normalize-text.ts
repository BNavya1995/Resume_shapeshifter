/** Unicode normalization for inputs (P4-API-03). */
export function normalizeUnicodeInput(text: string): string {
  return text.normalize("NFKC");
}
