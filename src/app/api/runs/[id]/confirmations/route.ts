import { handleApiError, jsonSuccess } from "@/lib/api-handler";
import { resolveTailoringRun } from "@/lib/resolve-run";
import { saveRun } from "@/lib/run-store";
import {
  ConfirmationsRequestSchema,
  TailoringRunResponseSchema,
} from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = ConfirmationsRequestSchema.parse(await request.json());

    const run = resolveTailoringRun({
      runId: id,
      clientRun: body.run,
      userConfirmations: body.confirmations,
    });

    saveRun(run);

    const payload = TailoringRunResponseSchema.parse({ run });
    return jsonSuccess(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
