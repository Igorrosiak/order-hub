import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";

import { env } from "./config/env.js";
import { createDb } from "./infra/db.js";
import { createOpenAIClient } from "./infra/openai-client.js";
import { createOrderRepository } from "./repositories/order-repository.js";
import { createLLMExtractor } from "./services/llm-extractor.js";
import { createOrderService } from "./services/order-service.js";
import { orderRoutes } from "./http/routes/orders.js";
import { registerErrorHandler } from "./http/error-handler.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport:
        env.NODE_ENV === "development"
          ? { target: "pino-pretty", options: { translateTime: "HH:MM:ss" } }
          : undefined,
    },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cors, { origin: env.CORS_ORIGIN });

  // Composition root — instâncias injetadas nas camadas que precisam.
  const db = createDb(env.DB_PATH);
  const openai = createOpenAIClient(env.OPENAI_API_KEY, env.OPENAI_TIMEOUT_MS);
  const repository = createOrderRepository(db);
  const extractor = createLLMExtractor(openai, env.OPENAI_MODEL);
  const service = createOrderService({ extractor, repository });

  registerErrorHandler(app);
  await app.register(orderRoutes, { service });

  app.get("/health", () => ({ status: "ok" }));

  return app;
}
