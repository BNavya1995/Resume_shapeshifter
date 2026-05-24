import type { TailoringRun } from "@/lib/schemas";

const globalLocks = globalThis as unknown as {
  __tailorInFlight?: Map<string, Promise<TailoringRun>>;
};

function getLocks(): Map<string, Promise<TailoringRun>> {
  if (!globalLocks.__tailorInFlight) {
    globalLocks.__tailorInFlight = new Map();
  }
  return globalLocks.__tailorInFlight;
}

/** Dedupe concurrent tailor requests for the same runId (P4-API-01). */
export function withTailorLock<T extends TailoringRun>(
  runId: string,
  fn: () => Promise<T>,
): Promise<T> {
  const locks = getLocks();
  const existing = locks.get(runId);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fn().finally(() => {
    locks.delete(runId);
  });

  locks.set(runId, promise);
  return promise;
}
