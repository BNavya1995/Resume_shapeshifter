const SECTION_HEADERS =
  /^(experience|work experience|employment|professional experience|education|skills|technical skills|projects|certifications|summary|profile|contact)\s*:?\s*$/im;

export function splitResumeSections(rawText: string): string {
  const lines = rawText.split(/\r?\n/);
  const sections: string[] = [];
  let current = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (SECTION_HEADERS.test(trimmed)) {
      if (current.trim()) sections.push(current.trim());
      current = `${trimmed}\n`;
    } else {
      current += `${line}\n`;
    }
  }
  if (current.trim()) sections.push(current.trim());

  if (sections.length <= 1) {
    return "Single block — infer sections from content.";
  }

  return sections
    .slice(0, 12)
    .map((s, i) => `Section ${i + 1}:\n${s.slice(0, 2000)}`)
    .join("\n\n");
}
