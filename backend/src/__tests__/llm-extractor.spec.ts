import { describe, expect, it, vi } from "vitest";
import {
  APIConnectionTimeoutError,
  AuthenticationError,
  PermissionDeniedError,
  RateLimitError,
} from "openai";

import { createLLMExtractor } from "../services/llm-extractor.js";
import {
  LLMAuthError,
  LLMExtractionError,
  LLMQuotaError,
  LLMRateLimitError,
  LLMRefusalError,
  LLMTimeoutError,
} from "../domain/errors.js";
import type { ExtractedOrder } from "../domain/order.js";

/**
 * Fakes do OpenAI client. Não usamos lib de mock — apenas um objeto com
 * a forma esperada (`beta.chat.completions.parse`). Mais leve e legível.
 */
function makeFakeClient(parseFn: ReturnType<typeof vi.fn>) {
  return {
    beta: {
      chat: {
        completions: {
          parse: parseFn,
        },
      },
    },
  } as unknown as Parameters<typeof createLLMExtractor>[0];
}

const PARSED_OK: ExtractedOrder = {
  cliente: "Mercado Central",
  itens: [
    {
      produto: "leite",
      quantidade: 10,
      unidade: "caixa",
      observacao: null,
    },
  ],
  data_entrega: "2026-05-16",
  data_entrega_raw: "amanhã",
  confidence: "alta",
  warnings: [],
};

function okCompletion(parsed: ExtractedOrder = PARSED_OK) {
  return {
    choices: [
      {
        finish_reason: "stop",
        message: { refusal: null, parsed },
      },
    ],
  };
}

describe("llm-extractor", () => {
  it("retorna ExtractedOrder quando o LLM responde com parsed válido", async () => {
    const parse = vi.fn().mockResolvedValue(okCompletion());
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");

    const result = await extract("10 caixas de leite para amanhã");
    expect(result.cliente).toBe("Mercado Central");
    expect(result.itens).toHaveLength(1);
    expect(result.itens[0]?.quantidade).toBe(10);
    expect(parse).toHaveBeenCalledOnce();
  });

  it("lança LLMRefusalError quando message.refusal vem preenchido", async () => {
    const parse = vi.fn().mockResolvedValue({
      choices: [
        {
          finish_reason: "stop",
          message: { refusal: "conteúdo ofensivo", parsed: null },
        },
      ],
    });
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");

    await expect(extract("...")).rejects.toBeInstanceOf(LLMRefusalError);
  });

  it("lança LLMExtractionError quando finish_reason !== 'stop'", async () => {
    const parse = vi.fn().mockResolvedValue({
      choices: [
        {
          finish_reason: "length",
          message: { refusal: null, parsed: PARSED_OK },
        },
      ],
    });
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");

    await expect(extract("...")).rejects.toBeInstanceOf(LLMExtractionError);
  });

  it("lança LLMExtractionError quando parsed vem null", async () => {
    const parse = vi.fn().mockResolvedValue({
      choices: [
        {
          finish_reason: "stop",
          message: { refusal: null, parsed: null },
        },
      ],
    });
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");

    await expect(extract("...")).rejects.toBeInstanceOf(LLMExtractionError);
  });

  it("retry uma vez em caso de timeout e sucede na segunda", async () => {
    const parse = vi
      .fn()
      .mockRejectedValueOnce(new APIConnectionTimeoutError({ message: "timeout" }))
      .mockResolvedValueOnce(okCompletion());

    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");
    const result = await extract("...");

    expect(parse).toHaveBeenCalledTimes(2);
    expect(result.cliente).toBe("Mercado Central");
  });

  it("propaga LLMTimeoutError se ambas as tentativas dão timeout", async () => {
    const parse = vi
      .fn()
      .mockRejectedValueOnce(new APIConnectionTimeoutError({ message: "timeout" }))
      .mockRejectedValueOnce(new APIConnectionTimeoutError({ message: "timeout" }));

    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");
    await expect(extract("...")).rejects.toBeInstanceOf(LLMTimeoutError);
  });

  it("aplica fallback de date-resolver quando LLM devolve data_entrega null mas raw preenchido", async () => {
    const parsedSemData = {
      ...PARSED_OK,
      data_entrega: null,
      data_entrega_raw: "hoje",
    };
    const parse = vi.fn().mockResolvedValue(okCompletion(parsedSemData));
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");

    const result = await extract("...");
    expect(result.data_entrega).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.data_entrega_raw).toBe("hoje");
  });

  it("não sobrescreve data_entrega quando LLM já normalizou", async () => {
    const parse = vi.fn().mockResolvedValue(okCompletion());
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");

    const result = await extract("...");
    expect(result.data_entrega).toBe("2026-05-16");
  });

  // OpenAI SDK desempacota body.error antes de construir; passamos a forma "interna".
  it("traduz AuthenticationError (401) em LLMAuthError", async () => {
    const parse = vi
      .fn()
      .mockRejectedValue(
        new AuthenticationError(
          401,
          { message: "invalid api key", code: "invalid_api_key", type: "invalid_request_error" },
          "invalid api key",
          {},
        ),
      );
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");
    await expect(extract("...")).rejects.toBeInstanceOf(LLMAuthError);
  });

  it("traduz PermissionDeniedError (403) em LLMAuthError", async () => {
    const parse = vi
      .fn()
      .mockRejectedValue(
        new PermissionDeniedError(
          403,
          { message: "forbidden", code: "forbidden", type: "forbidden" },
          "forbidden",
          {},
        ),
      );
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");
    await expect(extract("...")).rejects.toBeInstanceOf(LLMAuthError);
  });

  it("traduz RateLimitError com code=insufficient_quota em LLMQuotaError", async () => {
    const parse = vi
      .fn()
      .mockRejectedValue(
        new RateLimitError(
          429,
          {
            message: "You exceeded your quota",
            code: "insufficient_quota",
            type: "insufficient_quota",
          },
          "insufficient_quota",
          {},
        ),
      );
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");
    await expect(extract("...")).rejects.toBeInstanceOf(LLMQuotaError);
  });

  it("traduz RateLimitError genérico em LLMRateLimitError", async () => {
    const parse = vi
      .fn()
      .mockRejectedValue(
        new RateLimitError(
          429,
          {
            message: "Rate limit reached",
            code: "rate_limit_exceeded",
            type: "rate_limit",
          },
          "rate limited",
          {},
        ),
      );
    const extract = createLLMExtractor(makeFakeClient(parse), "gpt-4o-mini");
    await expect(extract("...")).rejects.toBeInstanceOf(LLMRateLimitError);
  });
});
