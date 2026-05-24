import { describe, expect, it } from "vitest";

import { AppError, ErrorCode } from "@/lib/errors";
import { validateAnalyzeInputs } from "@/lib/validate-input";

describe("validateAnalyzeInputs", () => {
  it("rejects short resume (P2-IN-01)", () => {
    expect(() =>
      validateAnalyzeInputs("short", "x".repeat(60)),
    ).toThrowError(AppError);
    try {
      validateAnalyzeInputs("short", "x".repeat(60));
    } catch (e) {
      expect((e as AppError).code).toBe(ErrorCode.INVALID_INPUT);
    }
  });

  it("rejects short JD (P2-IN-02)", () => {
    expect(() =>
      validateAnalyzeInputs("x".repeat(120), "too short"),
    ).toThrowError(AppError);
  });

  it("accepts resume at minimum length boundary (P4-API-02)", () => {
    expect(() =>
      validateAnalyzeInputs("x".repeat(100), "x".repeat(50)),
    ).not.toThrow();
  });

  it("rejects resume one character below minimum (P4-API-02)", () => {
    expect(() =>
      validateAnalyzeInputs("x".repeat(99), "x".repeat(50)),
    ).toThrowError(AppError);
  });
});
