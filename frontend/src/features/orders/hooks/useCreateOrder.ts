import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { humanizeError } from "@/lib/error-messages";
import { ordersApi } from "../api/orders-api";
import { orderKeys } from "../query-keys";

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (text: string) => ordersApi.create(text),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: orderKeys.lists() });
      qc.invalidateQueries({ queryKey: orderKeys.stats() });
      qc.invalidateQueries({ queryKey: orderKeys.analytics() });
      qc.setQueryData(orderKeys.detail(created.id), created);
      toast.success(`Pedido #${created.id} criado`);
    },
    onError: (err) => {
      toast.error(humanizeError(err));
    },
  });
}
