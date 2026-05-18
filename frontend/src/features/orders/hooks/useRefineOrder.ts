import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { RefineOrderRequest } from "@order-hub/schemas";
import { humanizeError } from "@/lib/error-messages";
import { ordersApi } from "../api/orders-api";
import { orderKeys } from "../query-keys";

export function useRefineOrder(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: RefineOrderRequest) => ordersApi.refine(id, body),
    onSuccess: (refined) => {
      qc.setQueryData(orderKeys.detail(id), refined);
      qc.invalidateQueries({ queryKey: orderKeys.lists() });
      qc.invalidateQueries({ queryKey: orderKeys.stats() });
      qc.invalidateQueries({ queryKey: orderKeys.analytics() });
      toast.success("Pedido refinado");
    },
    onError: (err) => {
      toast.error(humanizeError(err));
    },
  });
}
