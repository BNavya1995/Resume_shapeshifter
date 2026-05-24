import { MAX_BODY_BYTES } from "@/lib/constants";
import { AppError, ErrorCode } from "@/lib/errors";

export function assertJsonBodySize(request: Request): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return;

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return;

  const raw = request.headers.get("content-length");
  const contentLength = raw ? Number(raw) : NaN;

  // Not all environments set content-length. When absent, we fall back to parsing.
  if (!Number.isFinite(contentLength)) return;

  if (contentLength > MAX_BODY_BYTES) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `Request body is too large (max ${Math.round(MAX_BODY_BYTES / 1024)}KB).`,
    );
  }
}

