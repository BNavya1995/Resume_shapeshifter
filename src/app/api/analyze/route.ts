import { handleApiError, jsonSuccess } from "@/lib/api-handler";
import { orchestrateAnalyze } from "@/lib/orchestrator";
import { normalizeInputText } from "@/lib/mock-orchestrator";
import {
  RATE_LIMIT_ANALYZE_MAX,
  RATE_LIMIT_WINDOW_MS,
} from "@/lib/constants";
import { log } from "@/lib/log";
import { assertJsonBodySize } from "@/lib/request-limits";
import { assertRateLimitAllowed, getClientIp } from "@/lib/rate-limit";
import { saveRun } from "@/lib/run-store";
import {
  AnalyzeRequestSchema,
  TailoringRunResponseSchema,
} from "@/lib/schemas";
import { AppError, ErrorCode } from "@/lib/errors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    assertJsonBodySize(request);

    const ip = getClientIp(request);
    assertRateLimitAllowed({
      key: `analyze:${ip}`,
      limit: RATE_LIMIT_ANALYZE_MAX,
      windowMs: RATE_LIMIT_WINDOW_MS,
    });

    const body = AnalyzeRequestSchema.parse(await request.json());
    const resumeText = normalizeInputText(body.resume.content);
    const jdText = normalizeInputText(body.jobDescription.content);

    if (!resumeText || !jdText) {
      throw new AppError(
        ErrorCode.INVALID_INPUT,
        "Resume and job description are required.",
      );
    }

    const start = Date.now();
    const run = await orchestrateAnalyze({
      resumeText,
      jdText,
      runId: body.runId,
    });

    log("info", "analyze.completed", {
      runId: run.id,
      durationMs: Date.now() - start,
      resumeChars: resumeText.length,
      jdChars: jdText.length,
    });

    saveRun(run);

    const payload = TailoringRunResponseSchema.parse({ run });
    return jsonSuccess(payload);
  } catch (error) {
    log("warn", "analyze.failed", {
      ip: getClientIp(request),
      message: error instanceof Error ? error.message : String(error),
    });
    return handleApiError(error);
  }
}
