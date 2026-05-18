import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CreateOrderRequestSchema,
  type CreateOrderRequest,
  type OrderResponse,
} from "@order-hub/schemas";
import { useCreateOrder } from "./useCreateOrder";

interface UseOrderFormOptions {
  onCreated?: (order: OrderResponse) => void;
}

/**
 * Encapsula RHF + Zod resolver + mutation TanStack.
 * Componente só lida com UI; estado e validação ficam aqui.
 *
 * Aceita `onCreated` para o parent reagir ao sucesso
 * (ex.: selecionar o pedido recém-criado na lista).
 */
export function useOrderForm(options: UseOrderFormOptions = {}) {
  const form = useForm<CreateOrderRequest>({
    resolver: zodResolver(CreateOrderRequestSchema),
    defaultValues: { text: "" },
    mode: "onSubmit",
  });

  const createOrder = useCreateOrder();

  const onSubmit = form.handleSubmit(async (data) => {
    const created = await createOrder.mutateAsync(data.text);
    form.reset();
    options.onCreated?.(created);
  });

  return {
    form,
    onSubmit,
    isSubmitting: createOrder.isPending,
    error: createOrder.error,
    lastCreated: createOrder.data,
  };
}
