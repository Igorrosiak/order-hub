import { X } from "lucide-react";
import type { Confidence, OrderStatus } from "@order-hub/schemas";
import { Button } from "@/components/ui/button";
import type { OrderFilters } from "../../hooks/useOrderFilters";
import { statusLabel } from "../table/StatusBadge";
import { DateRangeFilter } from "./DateRangeFilter";
import { MultiSelectFilter } from "./MultiSelectFilter";
import { SearchInput } from "./SearchInput";

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = (
  ["estruturado", "aguardando_clarificacao", "pendente_revisao"] as const
).map((v) => ({ value: v, label: statusLabel(v) }));

const CONFIDENCE_OPTIONS: { value: Confidence; label: string }[] = [
  { value: "alta", label: "Alta" },
  { value: "media", label: "Média" },
  { value: "baixa", label: "Baixa" },
];

interface OrderFiltersBarProps {
  filters: OrderFilters;
  setFilters: (next: OrderFilters) => void;
  onReset: () => void;
  isActive: boolean;
}

export function OrderFiltersBar({
  filters,
  setFilters,
  onReset,
  isActive,
}: OrderFiltersBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        value={filters.search}
        onChange={(v) => setFilters({ ...filters, search: v })}
      />
      <MultiSelectFilter
        label="Status"
        options={STATUS_OPTIONS}
        selected={filters.status}
        onChange={(v) => setFilters({ ...filters, status: v })}
      />
      <MultiSelectFilter
        label="Confiança"
        options={CONFIDENCE_OPTIONS}
        selected={filters.confidence}
        onChange={(v) => setFilters({ ...filters, confidence: v })}
      />
      <DateRangeFilter
        from={filters.deliveryFrom}
        to={filters.deliveryTo}
        onChange={({ from, to }) =>
          setFilters({ ...filters, deliveryFrom: from, deliveryTo: to })
        }
      />
      {isActive ? (
        <Button variant="ghost" size="sm" onClick={onReset}>
          <X className="h-3.5 w-3.5" />
          Limpar
        </Button>
      ) : null}
    </div>
  );
}
