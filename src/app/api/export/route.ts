import { handleApiError, jsonSuccess } from "@/lib/api-handler";
import { orchestrateExport } from "@/lib/export";
import { resolveTailoringRun } from "@/lib/resolve-run";
import { saveRun } from "@/lib/run-store";
import { ExportRequestSchema, ExportResponseSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = ExportRequestSchema.parse(await request.json());

    const existing = resolveTailoringRun({
      runId: body.runId,
      clientRun: body.run,
      userConfirmations: body.userConfirmations,
    });

    const result = await orchestrateExport(existing, {
      userConfirmations: body.userConfirmations,
    });
    saveRun(result.run);

    const payload = ExportResponseSchema.parse(result);
    return jsonSuccess(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
