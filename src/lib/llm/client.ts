import Groq from "groq-sdk";

import {
  DEFAULT_GROQ_MODEL,
  LLM_MAX_TOKENS,
  LLM_TEMPERATURE,
} from "@/lib/constants";
import { AppError, ErrorCode } from "@/lib/errors";

export interface LlmUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface CompletionResult {
  content: string;
  usage: LlmUsage;
  model: string;
}

let client: Groq | null = null;

function getClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey?.trim()) {
    throw new AppError(
      ErrorCode.INTERNAL_ERROR,
      "LLM is not configured. Set GROQ_API_KEY on the server.",
    );
  }
  if (!client) {
    client = new Groq({ apiKey });
  }
  return client;
}

export function getDefaultModel(): string {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
}

function mapGroqError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const status =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status: unknown }).status === "number"
      ? (error as { status: number }).status
      : undefined;

  if (status === 429) {
    return new AppError(
      ErrorCode.RATE_LIMITED,
      "LLM rate limit reached. Please wait a moment and try again.",
      { cause: error },
    );
  }

  console.error("[llm] Groq request failed", error);
  return new AppError(
    ErrorCode.INTERNAL_ERROR,
    "LLM request failed. Please try again.",
    { cause: error },
  );
}

export async function chatCompletionJson(
  messages: ChatMessage[],
  options?: { model?: string; maxTokens?: number },
): Promise<CompletionResult> {
  const model = options?.model ?? getDefaultModel();

  try {
    const response = await getClient().chat.completions.create({
      model,
      messages,
      temperature: LLM_TEMPERATURE,
      max_tokens: options?.maxTokens ?? LLM_MAX_TOKENS,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new AppError(
        ErrorCode.INTERNAL_ERROR,
        "LLM returned an empty response.",
      );
    }

    const usage = response.usage;

    return {
      content,
      model: response.model ?? model,
      usage: {
        promptTokens: usage?.prompt_tokens ?? 0,
        completionTokens: usage?.completion_tokens ?? 0,
        totalTokens: usage?.total_tokens ?? 0,
      },
    };
  } catch (error) {
    throw mapGroqError(error);
  }
}

/** Retry once on rate limit with exponential backoff (P2-LLM-04). */
export async function chatCompletionJsonWithBackoff(
  messages: ChatMessage[],
  options?: { model?: string; maxTokens?: number },
): Promise<CompletionResult> {
  try {
    return await chatCompletionJson(messages, options);
  } catch (error) {
    if (error instanceof AppError && error.code === ErrorCode.RATE_LIMITED) {
      await new Promise((r) => setTimeout(r, 1500));
      return chatCompletionJson(messages, options);
    }
    throw error;
  }
}
