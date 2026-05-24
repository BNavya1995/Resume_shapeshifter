import { describe, expect, it } from "vitest";

import { AppError, ErrorCode, isAppError } from "@/lib/errors";

describe("AppError", () => {
  it("maps error codes to HTTP status", () => {
    expect(new AppError(ErrorCode.INVALID_INPUT, "bad").status).toBe(400);
    expect(new AppError(ErrorCode.LLM_SCHEMA_ERROR, "bad").status).toBe(422);
    expect(new AppError(ErrorCode.RATE_LIMITED, "slow").status).toBe(429);
    expect(new AppError(ErrorCode.INTERNAL_ERROR, "oops").status).toBe(500);
  });

  it("serializes without stack trace (P0-ERR-03)", () => {
    const json = new AppError(ErrorCode.INTERNAL_ERROR, "oops").toJSON();
    expect(json).toEqual({
      error: { code: ErrorCode.INTERNAL_ERROR, message: "oops" },
    });
    expect(JSON.stringify(json)).not.toContain("stack");
  });

  it("isAppError type guard works", () => {
    expect(isAppError(new AppError(ErrorCode.NOT_FOUND, "missing"))).toBe(true);
    expect(isAppError(new Error("nope"))).toBe(false);
  });
});
