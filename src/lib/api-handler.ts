import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { AppError, ErrorCode, isAppError } from "@/lib/errors";

export function jsonError(error: AppError) {
  return NextResponse.json(error.toJSON(), { status: error.status });
}

export function handleApiError(error: unknown): NextResponse {
  if (isAppError(error)) {
    return jsonError(error);
  }

  if (error instanceof ZodError) {
    return jsonError(
      new AppError(ErrorCode.INVALID_INPUT, "Invalid request body", {
        details: error.flatten(),
      }),
    );
  }

  console.error("[api] unhandled error", error);

  return jsonError(
    new AppError(ErrorCode.INTERNAL_ERROR, "An unexpected error occurred"),
  );
}

export function jsonSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}
