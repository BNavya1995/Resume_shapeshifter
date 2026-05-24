import { describe, expect, it } from "vitest";

import { assessParseQuality } from "@/lib/parse-quality";

describe("assessParseQuality", () => {
  it("flags very short extraction", () => {
    const result = assessParseQuality("abc");
    expect(result.quality).toBe("low");
  });

  it("accepts normal resume text", () => {
    const text =
      "Software Engineer with five years of experience building web applications using TypeScript and React. ".repeat(
        5,
      );
    expect(assessParseQuality(text).quality).toBe("high");
  });
});
