import type { OrderResponse } from "@order-hub/schemas";
import { hasCustomer } from "./customer";

/**
 * Remove warnings que o LLM gerou mas que ficaram "stale" — i.e.,
 * o campo está preenchido mas o warning ainda diz "não informado".
 * Acontece quando o LLM emite o aviso e simultaneamente extrai o valor.
 *
 * Heurística defensiva: se o warning faz match com padrões conhecidos
 * E o campo correspondente está preenchido no order, descarta.
 */
export function filterStaleWarnings(
  order: Pick<OrderResponse, "cliente" | "data_entrega">,
  warnings: string[],
): string[] {
  return warnings.filter((w) => !isStale(w, order));
}

function isStale(
  warning: string,
  order: Pick<OrderResponse, "cliente" | "data_entrega">,
): boolean {
  const w = warning.toLowerCase();

  if (
    hasCustomer(order.cliente) &&
    /cliente.*n[aã]o\s+(informad|identificad|encontrad|especificad)/.test(w)
  ) {
    return true;
  }

  if (
    order.data_entrega &&
    /(data|prazo).*entrega.*n[aã]o\s+(informad|identificad|encontrad|especificad)/.test(
      w,
    )
  ) {
    return true;
  }

  return false;
}
