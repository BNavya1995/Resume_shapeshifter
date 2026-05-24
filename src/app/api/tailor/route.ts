import { handleApiError, jsonSuccess } from "@/lib/api-handler";
import {
  RATE_LIMIT_TAILOR_MAX,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/constants";
import { log } from "@/lib/log";
import { orchestrateTailor } from "@/lib/orchestrator";
import { assertJsonBodySize } from "@/lib/request-limits";
import { assertRateLimitAllowed, getClientIp } from "@/lib/rate-limit";
import { resolveTailoringRun } from "@/lib/resolve-run";
import { getRun, saveRun } from "@/lib/run-store";
import { withTailorLock } from "@/lib/tailor-lock";
import {
  TailorRequestSchema,
  TailoringRunResponseSchema,
} from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    assertJsonBodySize(request);

    const ip = getClientIp(request);
    assertRateLimitAllowed({
      key: `tailor:${ip}`,
      limit: RATE_LIMIT_TAILOR_MAX,
      windowMs: RATE_LIMIT_WINDOW_MS,
    });

    const body = TailorRequestSchema.parse(await request.json());

    resolveTailoringRun({
      runId: body.runId,
      clientRun: body.run,
    });

    const start = Date.now();
    const run = await withTailorLock(body.runId, async () => {
      const latest = resolveTailoringRun({
        runId: body.runId,
        clientRun: getRun(body.runId) ?? body.run,
      });
      const tailored = await orchestrateTailor(latest);
      saveRun(tailored);
      return tailored;
    });

    log("info", "tailor.completed", {
      runId: run.id,
      durationMs: Date.now() - start,
    });

    const payload = TailoringRunResponseSchema.parse({ run });
    return jsonSuccess(payload);
  } catch (error) {
    log("warn", "tailor.failed", {
      ip: getClientIp(request),
      message: error instanceof Error ? error.message : String(error),
    });
    return handleApiError(error);
  }
}
