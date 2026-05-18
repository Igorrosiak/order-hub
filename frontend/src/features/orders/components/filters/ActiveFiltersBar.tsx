import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import { X } from "lucide-react";
import type { Confidence, OrderStatus } from "@order-hub/schemas";
import { confidenceLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { statusLabel } from "../table/StatusBadge";
import type { OrderFilters } from "../../hooks/useOrderFilters";

interface FilterChipProps {
  label: string;
  onRemove: () => void;
}

function FilterChip({ label, onRemove }: FilterChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium",
      )}
    >
      <span className="truncate max-w-48">{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remover filtro ${label}`}
        className="-mr-1 rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function formatDateChipLabel(from: string | null, to: string | null): string {
  const fmt = (iso: string) => format(parseISO(iso), "dd MMM", { locale: ptBR });
  if (from && to) return `Entrega: ${fmt(from)} → ${fmt(to)}`;
  if (from) return `Entrega: de ${fmt(from)}`;
  if (to) return `Entrega: até ${fmt(to)}`;
  return "Entrega";
}

interface ActiveFiltersBarProps {
  filters: OrderFilters;
  setFilters: (next: OrderFilters) => void;
}

export function ActiveFiltersBar({
  filters,
  setFilters,
}: ActiveFiltersBarProps) {
  const chips: { key: string; label: string; remove: () => void }[] = [];

  if (filters.search.trim()) {
    chips.push({
      key: "search",
      label: `Busca: "${filters.search.trim()}"`,
      remove: () => setFilters({ ...filters, search: "" }),
    });
  }

  for (const s of filters.status) {
    chips.push({
      key: `status:${s}`,
      label: `Status: ${statusLabel(s)}`,
      remove: () =>
        setFilters({
          ...filters,
          status: filters.status.filter((v: OrderStatus) => v !== s),
        }),
    });
  }

  for (const c of filters.confidence) {
    chips.push({
      key: `confidence:${c}`,
      label: `Confiança: ${confidenceLabel(c)}`,
      remove: () =>
        setFilters({
          ...filters,
          confidence: filters.confidence.filter((v: Confidence) => v !== c),
        }),
    });
  }

  if (filters.deliveryFrom || filters.deliveryTo) {
    chips.push({
      key: "date",
      label: formatDateChipLabel(filters.deliveryFrom, filters.deliveryTo),
      remove: () =>
        setFilters({ ...filters, deliveryFrom: null, deliveryTo: null }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      data-testid="active-filters-bar"
    >
      {chips.map((chip) => (
        <FilterChip key={chip.key} label={chip.label} onRemove={chip.remove} />
      ))}
    </div>
  );
}
