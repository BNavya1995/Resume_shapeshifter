import { handleApiError, jsonSuccess } from "@/lib/api-handler";
import { AppError, ErrorCode } from "@/lib/errors";
import { ParseDocumentResponseSchema } from "@/lib/schemas";
import { isFileUploadEnabled, parseResumeDocument } from "@/services/document-parser";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!isFileUploadEnabled()) {
      throw new AppError(
        ErrorCode.INVALID_INPUT,
        "File upload is not enabled on this server.",
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      throw new AppError(ErrorCode.INVALID_INPUT, "Missing file upload.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseResumeDocument(
      buffer,
      file.type || "application/octet-stream",
      file.name,
    );

    const payload = ParseDocumentResponseSchema.parse({
      text: parsed.text,
      parseQuality: parsed.parseQuality.quality,
      parseQualityReason: parsed.parseQuality.reason,
    });

    return jsonSuccess(payload);
  } catch (error) {
    return handleApiError(error);
  }
}
