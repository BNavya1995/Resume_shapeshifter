import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

import { MAX_FILE_BYTES } from "@/lib/constants";
import { AppError, ErrorCode } from "@/lib/errors";
import { assessParseQuality, type ParseQualityResult } from "@/lib/parse-quality";

export interface ParsedDocument {
  text: string;
  parseQuality: ParseQualityResult;
}

export function isFileUploadEnabled(): boolean {
  return process.env.ENABLE_FILE_UPLOAD === "true";
}

function detectKind(
  buffer: Buffer,
  mimeType: string,
  filename: string,
): "pdf" | "docx" | null {
  const lower = filename.toLowerCase();
  const head = buffer.subarray(0, 8);

  if (head.subarray(0, 5).toString("utf8") === "%PDF") {
    return "pdf";
  }

  if (head[0] === 0x50 && head[1] === 0x4b) {
    return "docx";
  }

  if (mimeType.includes("pdf") || lower.endsWith(".pdf")) {
    return "pdf";
  }

  if (
    mimeType.includes("wordprocessingml") ||
    mimeType.includes("msword") ||
    lower.endsWith(".docx")
  ) {
    return "docx";
  }

  return null;
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text.trim();
  } catch (error) {
    const message =
      error instanceof Error ? error.message.toLowerCase() : String(error);

    if (
      message.includes("password") ||
      message.includes("encrypted") ||
      message.includes("needs password")
    ) {
      throw new AppError(
        ErrorCode.INVALID_INPUT,
        "This PDF is password-protected. Remove the password or paste plain text.",
      );
    }

    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Could not read this PDF. Try pasting your resume as plain text.",
      { cause: error },
    );
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

async function extractDocxText(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value.trim();
  } catch (error) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Could not read this DOCX file. Try pasting plain text.",
      { cause: error },
    );
  }
}

export async function parseResumeDocument(
  buffer: Buffer,
  mimeType: string,
  filename: string,
): Promise<ParsedDocument> {
  if (buffer.length > MAX_FILE_BYTES) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      `File is too large (max ${Math.round(MAX_FILE_BYTES / (1024 * 1024))}MB).`,
    );
  }

  const kind = detectKind(buffer, mimeType, filename);
  if (!kind) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "Unsupported file type. Upload a PDF or DOCX file.",
    );
  }

  const text =
    kind === "pdf"
      ? await extractPdfText(buffer)
      : await extractDocxText(buffer);

  if (!text) {
    throw new AppError(
      ErrorCode.INVALID_INPUT,
      "No text could be extracted from this file. Try a different file or paste plain text.",
    );
  }

  return {
    text,
    parseQuality: assessParseQuality(text),
  };
}
