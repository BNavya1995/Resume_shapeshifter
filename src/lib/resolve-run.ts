import { AppError, ErrorCode } from "@/lib/errors";
import { getRun, saveRun } from "@/lib/run-store";
import { TailoringRunSchema, type TailoringRun } from "@/lib/schemas";

export interface ResolveRunOptions {
  runId: string;
  /** Client snapshot when serverless store missed the instance (Vercel). */
  clientRun?: TailoringRun | null;
  userConfirmations?: Record<string, boolean>;
}

/**
 * Resolve a tailoring run from in-memory store and/or client session payload.
 * Persists the merged run so same-instance follow-ups still work locally.
 */
export function resolveTailoringRun(options: ResolveRunOptions): TailoringRun {
  const stored = getRun(options.runId);
  const client = options.clientRun
    ? TailoringRunSchema.parse(options.clientRun)
    : undefined;

  if (client && client.id !== options.runId) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Run id does not match the submitted run payload.",
    );
  }

  let base: TailoringRun | undefined;
  if (stored && client) {
    base = TailoringRunSchema.parse({
      ...stored,
      ...client,
      userConfirmations: {
        ...stored.userConfirmations,
        ...client.userConfirmations,
      },
    });
  } else {
    base = client ?? stored;
  }

  if (!base) {
    throw new AppError(
      ErrorCode.NOT_FOUND,
      "Tailoring run not found. Please analyze again.",
    );
  }

  const merged = TailoringRunSchema.parse({
    ...base,
    userConfirmations: {
      ...base.userConfirmations,
      ...options.userConfirmations,
    },
  });

  saveRun(merged);
  return merged;
}
