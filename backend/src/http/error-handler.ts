import type { FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";

import {
  LLMAuthError,
  LLMExtractionError,
  LLMQuotaError,
  LLMRateLimitError,
  LLMRefusalError,
  LLMTimeoutError,
  OrderNotFound,
} from "../domain/errors.js";

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((err, req, reply) => {
    // Validação na borda HTTP via fastify-type-provider-zod
    if (hasZodFastifySchemaValidationErrors(err)) {
      return reply.code(400).send({
        error: "validation",
        context: err.validationContext, // "body" | "params" | "querystring" | "headers"
        issues: err.validation.map((v) => ({
          path: v.instancePath,
          message: v.message,
        })),
      });
    }

    // Zod usado dentro de services (não via Fastify) — raro mas defensivo
    if (err instanceof ZodError) {
      return reply.code(400).send({
        error: "validation",
        issues: err.flatten().fieldErrors,
      });
    }

    if (err instanceof OrderNotFound) {
      return reply.code(404).send({ error: "not_found" });
    }

    // Erros de configuração / billing da OpenAI — explícitos pro dev resolver
    if (err instanceof LLMAuthError) {
      req.log.error({ err }, "OpenAI auth error");
      return reply.code(503).send({
        error: "llm_auth",
        reason: err.message,
      });
    }

    if (err instanceof LLMQuotaError) {
      req.log.error({ err }, "OpenAI insufficient quota");
      return reply.code(503).send({
        error: "llm_quota",
        reason: err.message,
      });
    }

    if (err instanceof LLMRateLimitError) {
      return reply.code(429).send({
        error: "llm_rate_limit",
        reason: err.message,
      });
    }

    if (err instanceof LLMRefusalError) {
      return reply.code(422).send({ error: "llm_refusal", reason: err.reason });
    }

    if (err instanceof LLMExtractionError) {
      req.log.error(
        { err, cause: err.cause },
        "LLM extraction failed",
      );
      return reply.code(422).send({
        error: "extraction_failed",
        reason: err.message,
      });
    }

    if (err instanceof LLMTimeoutError) {
      return reply.code(504).send({ error: "llm_timeout" });
    }

    req.log.error(err);
    return reply.code(500).send({ error: "internal" });
  });
}
