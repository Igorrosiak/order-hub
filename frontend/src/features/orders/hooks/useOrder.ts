import { skipToken, useQuery } from "@tanstack/react-query";
import { ordersApi } from "../api/orders-api";
import { orderKeys } from "../query-keys";

export function useOrder(id: number | null) {
  return useQuery({
    queryKey: orderKeys.detail(id ?? -1),
    queryFn:
      id !== null
        ? ({ signal }) => ordersApi.getById(id, signal)
        : skipToken,
  });
}
