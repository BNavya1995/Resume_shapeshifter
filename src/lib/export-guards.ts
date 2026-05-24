import { getUnconfirmedHighRiskBulletIds } from "@/lib/guardrails";
import { AppError, ErrorCode } from "@/lib/errors";
import type { TailoringRun } from "@/lib/schemas";

export function isStrictExportMode(): boolean {
  return process.env.STRICT_EXPORT === "true";
}

export function assertExportAllowed(run: TailoringRun): void {
  if (!isStrictExportMode()) return;

  const unconfirmed = getUnconfirmedHighRiskBulletIds(
    run.tailored!,
    run.userConfirmations ?? {},
  );

  if (unconfirmed.length > 0) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `Confirm ${unconfirmed.length} high-risk bullet(s) before exporting (strict mode).`,
      { details: { unconfirmedBulletIds: unconfirmed } },
    );
  }
}
