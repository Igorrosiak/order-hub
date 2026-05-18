import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";

import {
  CreateOrderRequestSchema,
  OrderAnalyticsSchema,
  OrderListQuerySchema,
  OrderListResponseSchema,
  OrderResponseSchema,
  OrderStatsSchema,
  RefineOrderRequestSchema,
} from "@order-hub/schemas";
import type { OrderService } from "../../services/order-service.js";

const IdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

interface OrderRoutesOptions {
  service: OrderService;
}

export const orderRoutes: FastifyPluginAsyncZod<OrderRoutesOptions> = async (
  app,
  { service },
) => {
  app.post(
    "/pedido",
    {
      schema: {
        body: CreateOrderRequestSchema,
        response: { 201: OrderResponseSchema },
      },
    },
    async (req, reply) => {
      const order = await service.createFromText(req.body.text);
      return reply.code(201).send(order);
    },
  );

  app.get(
    "/pedidos",
    {
      schema: {
        querystring: OrderListQuerySchema,
        response: { 200: OrderListResponseSchema },
      },
    },
    async (req) => service.list(req.query),
  );

  app.get(
    "/pedidos/stats",
    {
      schema: { response: { 200: OrderStatsSchema } },
    },
    async () => service.stats(),
  );

  app.get(
    "/pedidos/analytics",
    {
      schema: { response: { 200: OrderAnalyticsSchema } },
    },
    async () => service.analytics(),
  );

  app.get(
    "/pedido/:id",
    {
      schema: {
        params: IdParamSchema,
        response: { 200: OrderResponseSchema },
      },
    },
    async (req) => service.getById(req.params.id),
  );

  app.patch(
    "/pedido/:id/refine",
    {
      schema: {
        params: IdParamSchema,
        body: RefineOrderRequestSchema,
        response: { 200: OrderResponseSchema },
      },
    },
    async (req) => service.refineOrder(req.params.id, req.body),
  );
};
