import { useQuery } from "@tanstack/react-query";
import { ordersApi } from "../api/orders-api";
import { orderKeys } from "../query-keys";

export function useOrderStats() {
  return useQuery({
    queryKey: orderKeys.stats(),
    queryFn: ({ signal }) => ordersApi.stats(signal),
  });
}
