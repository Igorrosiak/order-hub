import type { OrderListQuery } from "@order-hub/schemas";

const ROOT = ["orders"] as const;

/**
 * Factory de query keys — evita string mágica espalhada e
 * facilita invalidação seletiva via prefix matching.
 *
 * `lists()` é o prefix → invalidar com ele atinge todas as variações
 * de filtro (`list({status:...})`, `list({search:...})`, etc.).
 */
export const orderKeys = {
  lists: () => [...ROOT, "list"] as const,
  list: (q?: OrderListQuery) => [...ROOT, "list", q ?? {}] as const,
  detail: (id: number) => [...ROOT, "detail", id] as const,
  stats: () => [...ROOT, "stats"] as const,
  analytics: () => [...ROOT, "analytics"] as const,
};
