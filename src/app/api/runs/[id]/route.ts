import { handleApiError, jsonSuccess } from "@/lib/api-handler";
import { AppError, ErrorCode } from "@/lib/errors";
import { getRun } from "@/lib/run-store";
import { TailoringRunResponseSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const run = getRun(id);

    if (!run) {
      throw new AppError(ErrorCode.NOT_FOUND, "Tailoring run not found.");
    }

    const payload = TailoringRunResponseSchema.parse({ run });
    return jsonSuccess(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
