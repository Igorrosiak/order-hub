import { describe, expect, it } from "vitest";
import { ApiError } from "./api-client";
import { humanizeError } from "./error-messages";

describe("humanizeError", () => {
  it("maps known ApiError codes to PT-BR messages", () => {
    expect(humanizeError(new ApiError(400, "validation", "x"))).toMatch(
      /fora do formato/i,
    );
    expect(humanizeError(new ApiError(404, "not_found", "x"))).toBe(
      "Pedido não encontrado.",
    );
    expect(humanizeError(new ApiError(504, "llm_timeout", "x"))).toMatch(
      /demorou demais/i,
    );
    expect(humanizeError(new ApiError(429, "llm_rate_limit", "x"))).toMatch(
      /Muitas requisições/i,
    );
    expect(humanizeError(new ApiError(500, "internal", "x"))).toMatch(
      /Erro interno/i,
    );
  });

  it("preserves message for llm_refusal", () => {
    expect(humanizeError(new ApiError(422, "llm_refusal", "conteúdo proibido"))).toMatch(
      /conteúdo proibido/,
    );
  });

  it("falls back to 'Erro: <code>' for unknown ApiError codes", () => {
    expect(humanizeError(new ApiError(500, "weird_thing", "x"))).toBe(
      "Erro: weird_thing",
    );
  });

  it("uses Error.message for plain Errors", () => {
    expect(humanizeError(new Error("boom"))).toBe("boom");
  });

  it("returns generic fallback for non-error throws", () => {
    expect(humanizeError("string")).toBe("Erro inesperado.");
    expect(humanizeError(null)).toBe("Erro inesperado.");
    expect(humanizeError(undefined)).toBe("Erro inesperado.");
    expect(humanizeError({})).toBe("Erro inesperado.");
  });

  it("returns generic fallback for Error with empty message", () => {
    expect(humanizeError(new Error(""))).toBe("Erro inesperado.");
  });
});
