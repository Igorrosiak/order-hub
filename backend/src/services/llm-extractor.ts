import { zodResponseFormat } from "openai/helpers/zod";
import {
  APIConnectionTimeoutError,
  APIUserAbortError,
  AuthenticationError,
  PermissionDeniedError,
  RateLimitError,
} from "openai";

import { ExtractedOrderSchema } from "@order-hub/schemas";
import type {
  ClarificationQuestion,
  RefineOrderRequest,
} from "@order-hub/schemas";
import {
  LLMAuthError,
  LLMExtractionError,
  LLMQuotaError,
  LLMRateLimitError,
  LLMRefusalError,
  LLMTimeoutError,
} from "../domain/errors.js";
import type { ExtractedOrder } from "../domain/order.js";
import type { OpenAIClient } from "../infra/openai-client.js";
import { buildExtractOrderMessages } from "./prompts/extract-order-v1.js";
import { buildRefineOrderMessages } from "./prompts/refine-order-v1.js";
import { resolveRelativeDate, todayIso } from "./date-resolver.js";

export type LLMExtractor = ReturnType<typeof createLLMExtractor>;

const RETRY_BACKOFF_MS = 500;

export function createLLMExtractor(client: OpenAIClient, model: string) {
  async function callParseWithRetry(messages: ReturnType<typeof buildExtractOrderMessages>) {
    const responseFormat = zodResponseFormat(ExtractedOrderSchema, "pedido");

    const callOnce = () =>
      client.beta.chat.completions.parse({
        model,
        temperature: 0,
        messages,
        response_format: responseFormat,
      });

    try {
      return await callOnce();
    } catch (err) {
      const classified = classifyOpenAIError(err);
      if (classified) throw classified;
      if (!isTimeoutError(err)) {
        throw new LLMExtractionError("falha ao consultar o modelo", err);
      }
      await sleep(RETRY_BACKOFF_MS);
      try {
        return await callOnce();
      } catch (retryErr) {
        const retryClassified = classifyOpenAIError(retryErr);
        if (retryClassified) throw retryClassified;
        if (isTimeoutError(retryErr)) throw new LLMTimeoutError();
        throw new LLMExtractionError(
          "falha ao consultar o modelo após retry",
          retryErr,
        );
      }
    }
  }

  function unwrap(completion: Awaited<ReturnType<typeof callParseWithRetry>>): ExtractedOrder {
    const choice = completion.choices[0];
    if (!choice) {
      throw new LLMExtractionError("modelo não retornou nenhuma escolha");
    }
    if (choice.message.refusal) {
      throw new LLMRefusalError(choice.message.refusal);
    }
    if (choice.finish_reason !== "stop") {
      throw new LLMExtractionError(
        `finish_reason inesperado: ${choice.finish_reason}`,
      );
    }
    if (!choice.message.parsed) {
      throw new LLMExtractionError("modelo não retornou JSON estruturado");
    }
    return enrichWithResolvedDate(choice.message.parsed);
  }

  async function extractOrder(text: string): Promise<ExtractedOrder> {
    const today = todayIso();
    const messages = buildExtractOrderMessages(text, today);
    const completion = await callParseWithRetry(messages);
    return unwrap(completion);
  }

  async function refineExtraction(input: {
    previous: ExtractedOrder;
    questions: ClarificationQuestion[];
    answers: RefineOrderRequest["answers"];
  }): Promise<ExtractedOrder> {
    const today = todayIso();
    const messages = buildRefineOrderMessages({ ...input, today });
    const completion = await callParseWithRetry(messages);
    return unwrap(completion);
  }

  return Object.assign(extractOrder, { refineExtraction });
}

/**
 * Se o LLM devolveu data_entrega_raw mas não conseguiu normalizar para ISO,
 * tentamos via regex PT-BR. Mais confiável que confiar 100% no LLM para datas.
 */
function enrichWithResolvedDate(extracted: ExtractedOrder): ExtractedOrder {
  if (extracted.data_entrega) return extracted;
  if (!extracted.data_entrega_raw) return extracted;

  const resolved = resolveRelativeDate(extracted.data_entrega_raw);
  if (!resolved) return extracted;

  return { ...extracted, data_entrega: resolved };
}

function isTimeoutError(err: unknown): boolean {
  if (err instanceof APIConnectionTimeoutError) return true;
  if (err instanceof APIUserAbortError) return true;
  if (err instanceof Error && /timeout/i.test(err.message)) return true;
  return false;
}

/**
 * Traduz erros do SDK OpenAI em domain errors específicos.
 * Devolve null quando não é um caso conhecido (deixa o caller decidir).
 *
 * Casos cobertos:
 *  - 401 AuthenticationError → LLMAuthError (chave inválida)
 *  - 403 PermissionDeniedError → LLMAuthError (sem permissão pro modelo)
 *  - 429 RateLimitError + code=insufficient_quota → LLMQuotaError (sem créditos)
 *  - 429 RateLimitError genérico → LLMRateLimitError
 */
function classifyOpenAIError(err: unknown):
  | LLMAuthError
  | LLMQuotaError
  | LLMRateLimitError
  | null {
  if (err instanceof AuthenticationError) {
    return new LLMAuthError(
      "chave OPENAI_API_KEY inválida ou revogada — verifique em https://platform.openai.com/api-keys",
    );
  }
  if (err instanceof PermissionDeniedError) {
    return new LLMAuthError(
      "chave OPENAI_API_KEY sem permissão para o modelo configurado",
    );
  }
  if (err instanceof RateLimitError) {
    const code =
      (err as { code?: string | null }).code ??
      (err as { error?: { code?: string } }).error?.code;
    if (code === "insufficient_quota") {
      return new LLMQuotaError();
    }
    return new LLMRateLimitError();
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
