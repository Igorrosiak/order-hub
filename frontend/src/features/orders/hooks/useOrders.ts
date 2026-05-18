import { useQuery } from "@tanstack/react-query";
import type { OrderListQuery } from "@order-hub/schemas";
import { ordersApi } from "../api/orders-api";
import { orderKeys } from "../query-keys";

export function useOrders(query?: OrderListQuery) {
  return useQuery({
    queryKey: orderKeys.list(query),
    queryFn: ({ signal }) => ordersApi.list(query, signal),
    placeholderData: (previous) => previous,
  });
}
