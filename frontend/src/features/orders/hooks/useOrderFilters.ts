import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ConfidenceSchema,
  OrderStatusSchema,
  type Confidence,
  type OrderStatus,
} from "@order-hub/schemas";

/**
 * Estado dos filtros como o front os modela.
 * O mapeamento para o querystring do backend acontece em DashboardPage
 * (deliveryFrom → from, deliveryTo → to).
 */
export interface OrderFilters {
  search: string;
  status: OrderStatus[];
  confidence: Confidence[];
  deliveryFrom: string | null;
  deliveryTo: string | null;
}

const EMPTY_FILTERS: OrderFilters = {
  search: "",
  status: [],
  confidence: [],
  deliveryFrom: null,
  deliveryTo: null,
};

function hasActiveFilters(f: OrderFilters): boolean {
  return (
    f.search.trim().length > 0 ||
    f.status.length > 0 ||
    f.confidence.length > 0 ||
    f.deliveryFrom !== null ||
    f.deliveryTo !== null
  );
}

const SEARCH_KEYS = ["search", "status", "confidence", "from", "to"] as const;

function parseEnumList<T extends string>(
  raw: string | null,
  validator: (v: string) => v is T,
): T[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((v) => v.trim())
    .filter(validator);
}

const isOrderStatus = (v: string): v is OrderStatus =>
  OrderStatusSchema.safeParse(v).success;

const isConfidence = (v: string): v is Confidence =>
  ConfidenceSchema.safeParse(v).success;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(raw: string | null): string | null {
  return raw && ISO_DATE_RE.test(raw) ? raw : null;
}

export function useOrderFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<OrderFilters>(
    () => ({
      search: searchParams.get("search") ?? "",
      status: parseEnumList(searchParams.get("status"), isOrderStatus),
      confidence: parseEnumList(
        searchParams.get("confidence"),
        isConfidence,
      ),
      deliveryFrom: parseDate(searchParams.get("from")),
      deliveryTo: parseDate(searchParams.get("to")),
    }),
    [searchParams],
  );

  const setFilters = useCallback(
    (next: OrderFilters) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (next.search.trim()) params.set("search", next.search.trim());
          else params.delete("search");

          if (next.status.length > 0) params.set("status", next.status.join(","));
          else params.delete("status");

          if (next.confidence.length > 0)
            params.set("confidence", next.confidence.join(","));
          else params.delete("confidence");

          if (next.deliveryFrom) params.set("from", next.deliveryFrom);
          else params.delete("from");

          if (next.deliveryTo) params.set("to", next.deliveryTo);
          else params.delete("to");

          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const reset = useCallback(() => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        SEARCH_KEYS.forEach((k) => params.delete(k));
        return params;
      },
      { replace: true },
    );
  }, [setSearchParams]);

  return {
    filters,
    setFilters,
    reset,
    isActive: hasActiveFilters(filters),
    defaults: EMPTY_FILTERS,
  };
}
