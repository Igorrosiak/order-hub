import { useQuery } from "@tanstack/react-query";
import { ordersApi } from "../api/orders-api";
import { orderKeys } from "../query-keys";

export function useOrderAnalytics() {
  return useQuery({
    queryKey: orderKeys.analytics(),
    queryFn: ({ signal }) => ordersApi.analytics(signal),
  });
}
