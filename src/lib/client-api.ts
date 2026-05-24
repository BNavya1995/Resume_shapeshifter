import {
  ApiErrorBodySchema,
  ExportResponseSchema,
  ParseDocumentResponseSchema,
  TailoringRunResponseSchema,
  type AnalyzeRequest,
  type ExportRequest,
  type ExportResponse,
  type TailorRequest,
  type TailoringRun,
} from "@/lib/schemas";

export class ClientApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ClientApiError";
    this.status = status;
    this.code = code;
  }
}

async function parseResponse<T>(
  response: Response,
  schema: { parse: (data: unknown) => T },
): Promise<T> {
  const json: unknown = await response.json().catch(() => ({}));

  if (!response.ok) {
    const parsed = ApiErrorBodySchema.safeParse(json);
    if (parsed.success) {
      throw new ClientApiError(
        response.status,
        parsed.data.error.code,
        parsed.data.error.message,
      );
    }
    throw new ClientApiError(
      response.status,
      "UNKNOWN",
      "Request failed. Please try again.",
    );
  }

  return schema.parse(json);
}

export async function analyzeResume(
  body: AnalyzeRequest,
  signal?: AbortSignal,
): Promise<TailoringRun> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  const data = await parseResponse(response, TailoringRunResponseSchema);
  return data.run;
}

export async function tailorResume(
  body: TailorRequest,
  signal?: AbortSignal,
): Promise<TailoringRun> {
  const response = await fetch("/api/tailor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  const data = await parseResponse(response, TailoringRunResponseSchema);
  return data.run;
}

export async function exportRun(
  body: ExportRequest,
  signal?: AbortSignal,
): Promise<ExportResponse> {
  const response = await fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  return parseResponse(response, ExportResponseSchema);
}

export async function saveConfirmations(
  runId: string,
  confirmations: Record<string, boolean>,
  run?: TailoringRun,
): Promise<TailoringRun> {
  const response = await fetch(`/api/runs/${runId}/confirmations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ confirmations, ...(run ? { run } : {}) }),
  });

  const data = await parseResponse(response, TailoringRunResponseSchema);
  return data.run;
}

export async function parseResumeDocument(file: File): Promise<{
  text: string;
  parseQuality: "high" | "low";
  parseQualityReason?: string;
}> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/parse-document", {
    method: "POST",
    body: formData,
  });

  return parseResponse(response, ParseDocumentResponseSchema);
}
