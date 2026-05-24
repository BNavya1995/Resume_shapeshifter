import { readFileSync } from "node:fs";
import { join } from "node:path";

export function loadTemplate(filename: string): string {
  const path = join(process.cwd(), "src", "templates", filename);
  return readFileSync(path, "utf-8");
}

export function fillTemplate(
  template: string,
  variables: Record<string, string>,
): string {
  let html = template;
  for (const [key, value] of Object.entries(variables)) {
    html = html.replaceAll(`{{${key}}}`, value);
  }
  return html;
}
