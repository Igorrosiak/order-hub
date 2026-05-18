import {
  OrderAnalyticsSchema,
  OrderListResponseSchema,
  OrderResponseSchema,
  OrderStatsSchema,
  type OrderAnalytics,
  type OrderListQuery,
  type OrderListResponse,
  type OrderResponse,
  type OrderStats,
  type RefineOrderRequest,
} from "@order-hub/schemas";
import { request } from "@/lib/api-client";

function toQueryString(q?: OrderListQuery): string {
  if (!q) return "";
  const params = new URLSearchParams();
  if (q.search) params.set("search", q.search);
  if (q.status && q.status.length > 0) params.set("status", q.status.join(","));
  if (q.confidence && q.confidence.length > 0)
    params.set("confidence", q.confidence.join(","));
  if (q.from) params.set("from", q.from);
  if (q.to) params.set("to", q.to);
  if (q.sortBy) params.set("sortBy", q.sortBy);
  if (q.sortDir) params.set("sortDir", q.sortDir);
  if (q.page && q.page > 1) params.set("page", String(q.page));
  const s = params.toString();
  return s ? `?${s}` : "";
}

export const ordersApi = {
  list(
    query?: OrderListQuery,
    signal?: AbortSignal,
  ): Promise<OrderListResponse> {
    return request(`/pedidos${toQueryString(query)}`, {
      schema: OrderListResponseSchema,
      signal,
    });
  },

  stats(signal?: AbortSignal): Promise<OrderStats> {
    return request("/pedidos/stats", { schema: OrderStatsSchema, signal });
  },

  analytics(signal?: AbortSignal): Promise<OrderAnalytics> {
    return request("/pedidos/analytics", {
      schema: OrderAnalyticsSchema,
      signal,
    });
  },

  getById(id: number, signal?: AbortSignal): Promise<OrderResponse> {
    return request(`/pedido/${id}`, { schema: OrderResponseSchema, signal });
  },

  create(text: string): Promise<OrderResponse> {
    return request("/pedido", {
      method: "POST",
      body: { text },
      schema: OrderResponseSchema,
    });
  },

  refine(id: number, body: RefineOrderRequest): Promise<OrderResponse> {
    return request(`/pedido/${id}/refine`, {
      method: "PATCH",
      body,
      schema: OrderResponseSchema,
    });
  },
};
