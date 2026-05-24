import {
  MAX_JD_CHARS,
  MAX_RESUME_CHARS,
  MIN_JD_CHARS,
  MIN_RESUME_CHARS,
} from "@/lib/constants";
import { AppError, ErrorCode } from "@/lib/errors";

export function validateResumeText(text: string): void {
  if (text.length < MIN_RESUME_CHARS) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `Resume must be at least ${MIN_RESUME_CHARS} characters.`,
    );
  }
  if (text.length > MAX_RESUME_CHARS) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `Resume is too long (max ${MAX_RESUME_CHARS} characters).`,
    );
  }
}

export function validateJdText(text: string): void {
  if (text.length < MIN_JD_CHARS) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `Job description must be at least ${MIN_JD_CHARS} characters.`,
    );
  }
  if (text.length > MAX_JD_CHARS) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `Job description is too long (max ${MAX_JD_CHARS} characters).`,
    );
  }
}

export function validateAnalyzeInputs(resumeText: string, jdText: string): void {
  validateResumeText(resumeText);
  validateJdText(jdText);
}
