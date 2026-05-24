import { describe, expect, it } from "vitest";

import { assertExportable } from "@/lib/export";
import { AppError } from "@/lib/errors";
import { loadSampleTailoringRunFixture } from "@/lib/mock-orchestrator";

describe("assertExportable", () => {
  it("allows tailored runs with tailored resume data", () => {
    const run = loadSampleTailoringRunFixture();
    expect(() => assertExportable(run)).not.toThrow();
  });

  it("rejects analyzed-only runs", () => {
    const run = loadSampleTailoringRunFixture();
    expect(() =>
      assertExportable({
        ...run,
        status: "analyzed",
        tailored: undefined,
      }),
    ).toThrow(AppError);
  });
});
