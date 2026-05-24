export function sanitizeExportBasename(
  jobTitle: string,
  company: string,
): string {
  const parts = [jobTitle, company].filter(Boolean).join("-");
  const sanitized = parts
    .replace(/[^a-z0-9._-]+/gi, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 80);

  return sanitized || "resume-shapeshifter";
}
