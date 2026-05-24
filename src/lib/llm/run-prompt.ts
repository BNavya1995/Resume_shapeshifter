import type { z } from "zod";

import { LLM_MAX_RETRIES } from "@/lib/constants";
import { AppError, ErrorCode } from "@/lib/errors";
import {
  chatCompletionJsonWithBackoff,
  type ChatMessage,
  type CompletionResult,
} from "@/lib/llm/client";
import { parseJsonObject } from "@/lib/llm/json-utils";

export interface RunPromptOptions<T extends z.ZodType> {
  name: string;
  messages: ChatMessage[];
  schema: T;
  model?: string;
  maxTokens?: number;
}

export interface RunPromptResult<T> {
  data: T;
  usage: CompletionResult["usage"];
  model: string;
  attempts: number;
}

function buildRepairMessage(parseError: string): ChatMessage {
  return {
    role: "user",
    content: `Your previous response was not valid JSON for the required schema. Fix it and respond with JSON only. Parse error: ${parseError.slice(0, 500)}`,
  };
}

export async function runPrompt<T extends z.ZodType>(
  options: RunPromptOptions<T>,
): Promise<RunPromptResult<z.infer<T>>> {
  const messages: ChatMessage[] = [...options.messages];
  let lastError = "Unknown validation error";
  let totalUsage: CompletionResult["usage"] = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
  };
  let model = "";

  for (let attempt = 1; attempt <= LLM_MAX_RETRIES + 1; attempt++) {
    const completion = await chatCompletionJsonWithBackoff(messages, {
      model: options.model,
      maxTokens: options.maxTokens,
    });

    model = completion.model;
    totalUsage = {
      promptTokens: totalUsage.promptTokens + completion.usage.promptTokens,
      completionTokens:
        totalUsage.completionTokens + completion.usage.completionTokens,
      totalTokens: totalUsage.totalTokens + completion.usage.totalTokens,
    };

    try {
      const parsed = parseJsonObject(completion.content);
      const data = options.schema.parse(parsed);
      console.info(
        `[llm] ${options.name} ok model=${model} attempts=${attempt} tokens=${totalUsage.totalTokens}`,
      );
      return { data, usage: totalUsage, model, attempts: attempt };
    } catch (error) {
      lastError =
        error instanceof Error ? error.message : "Schema validation failed";
      console.warn(
        `[llm] ${options.name} attempt ${attempt} failed:`,
        lastError,
      );

      if (attempt <= LLM_MAX_RETRIES) {
        messages.push(
          { role: "assistant", content: completion.content },
          buildRepairMessage(lastError),
        );
      }
    }
  }

  throw new AppError(
    ErrorCode.LLM_SCHEMA_ERROR,
    `Could not parse LLM response for ${options.name}.`,
    { details: { lastError } },
  );
}
