/** Strip markdown code fences and extract JSON object (P2-LLM-02, P2-LLM-07). */
export function extractJsonText(raw: string): string {
  let text = raw.trim();

  const fenceMatch = text.match(/^```(?:json)?\s*([\s\S]*?)```\s*$/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  } else if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  }

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }

  return text;
}

export function parseJsonObject(raw: string): unknown {
  const jsonText = extractJsonText(raw);
  return JSON.parse(jsonText) as unknown;
}
