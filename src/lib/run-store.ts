import type { TailoringRun } from "@/lib/schemas";

/** In-memory run store for API routes (survives hot reload in dev). */
const globalStore = globalThis as unknown as {
  __tailoringRuns?: Map<string, TailoringRun>;
};

function getStore(): Map<string, TailoringRun> {
  if (!globalStore.__tailoringRuns) {
    globalStore.__tailoringRuns = new Map();
  }
  return globalStore.__tailoringRuns;
}

export function saveRun(run: TailoringRun): void {
  getStore().set(run.id, run);
}

export function getRun(id: string): TailoringRun | undefined {
  return getStore().get(id);
}
