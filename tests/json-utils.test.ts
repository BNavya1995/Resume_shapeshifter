import { describe, expect, it } from "vitest";

import { extractJsonText, parseJsonObject } from "@/lib/llm/json-utils";

describe("extractJsonText", () => {
  it("strips markdown fences (P2-LLM-02)", () => {
    const raw = '```json\n{"a":1}\n```';
    expect(extractJsonText(raw)).toBe('{"a":1}');
  });

  it("extracts first JSON object from prose (P2-LLM-07)", () => {
    const raw = 'Here is the result:\n{"ok":true}\nThanks.';
    expect(extractJsonText(raw)).toBe('{"ok":true}');
  });
});

describe("parseJsonObject", () => {
  it("parses fenced JSON", () => {
    expect(parseJsonObject('```\n{"x":2}\n```')).toEqual({ x: 2 });
  });
});
