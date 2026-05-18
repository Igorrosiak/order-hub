import { useState } from "react";
import {
  addDays,
  endOfMonth,
  format,
  parseISO,
  startOfDay,
  startOfMonth,
} from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import { CalendarIcon, ChevronDown, X } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

const ISO = "yyyy-MM-dd";

function toRange(
  from: string | null,
  to: string | null,
): DateRange | undefined {
  if (!from && !to) return undefined;
  return {
    from: from ? parseISO(from) : undefined,
    to: to ? parseISO(to) : undefined,
  };
}

function formatTriggerLabel(from: string | null, to: string | null): string {
  if (!from && !to) return "Período";
  const fromTxt = from
    ? format(parseISO(from), "dd MMM", { locale: ptBR })
    : null;
  const toTxt = to ? format(parseISO(to), "dd MMM", { locale: ptBR }) : null;
  if (fromTxt && toTxt) return `${fromTxt} → ${toTxt}`;
  if (fromTxt) return `de ${fromTxt}`;
  return `até ${toTxt}`;
}

interface Preset {
  label: string;
  build: () => { from: string; to: string };
}

const PRESETS: Preset[] = [
  {
    label: "Hoje",
    build: () => {
      const d = format(startOfDay(new Date()), ISO);
      return { from: d, to: d };
    },
  },
  {
    label: "Amanhã",
    build: () => {
      const d = format(addDays(startOfDay(new Date()), 1), ISO);
      return { from: d, to: d };
    },
  },
  {
    label: "Próximos 7 dias",
    build: () => ({
      from: format(startOfDay(new Date()), ISO),
      to: format(addDays(startOfDay(new Date()), 6), ISO),
    }),
  },
  {
    label: "Próximos 30 dias",
    build: () => ({
      from: format(startOfDay(new Date()), ISO),
      to: format(addDays(startOfDay(new Date()), 29), ISO),
    }),
  },
  {
    label: "Este mês",
    build: () => ({
      from: format(startOfMonth(new Date()), ISO),
      to: format(endOfMonth(new Date()), ISO),
    }),
  },
  {
    label: "Próximo mês",
    build: () => {
      const next = addDays(endOfMonth(new Date()), 1);
      return {
        from: format(startOfMonth(next), ISO),
        to: format(endOfMonth(next), ISO),
      };
    },
  },
];

interface DateRangeFilterProps {
  from: string | null;
  to: string | null;
  onChange: (next: { from: string | null; to: string | null }) => void;
}

export function DateRangeFilter({ from, to, onChange }: DateRangeFilterProps) {
  const [open, setOpen] = useState(false);
  const isActive = from !== null || to !== null;
  const isWide = useMediaQuery("(min-width: 640px)");

  const handleRangeSelect = (range: DateRange | undefined) => {
    if (!range) {
      onChange({ from: null, to: null });
      return;
    }
    onChange({
      from: range.from ? format(range.from, ISO) : null,
      to: range.to ? format(range.to, ISO) : null,
    });
  };

  const handlePreset = (preset: Preset) => {
    onChange(preset.build());
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange({ from: null, to: null });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("gap-1.5", isActive && "border-primary/40")}
          aria-label="Período de entrega"
        >
          <CalendarIcon className="h-3.5 w-3.5" />
          <span className="truncate">{formatTriggerLabel(from, to)}</span>
          {isActive ? (
            <button
              type="button"
              onClick={handleClear}
              className="ml-1 rounded p-0.5 hover:bg-accent"
              aria-label="Remover período"
            >
              <X className="h-3 w-3" />
            </button>
          ) : (
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-auto p-0 max-h-[min(85vh,40rem)] overflow-y-auto"
      >
        <div className="flex flex-col sm:flex-row">
          <div
            className={cn(
              "flex p-2 min-w-36",
              // mobile: presets em linha que rola horizontal
              "flex-row gap-1 overflow-x-auto border-b border-border",
              // desktop: presets em coluna
              "sm:flex-col sm:gap-0 sm:overflow-visible sm:border-b-0 sm:border-r",
            )}
          >
            <p className="hidden sm:block px-2 py-1 text-xs font-medium text-muted-foreground">
              Atalhos
            </p>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handlePreset(p)}
                className="shrink-0 whitespace-nowrap rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
              >
                {p.label}
              </button>
            ))}
            {isActive ? (
              <button
                type="button"
                onClick={() => {
                  onChange({ from: null, to: null });
                  setOpen(false);
                }}
                className="shrink-0 whitespace-nowrap rounded-sm px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground sm:mt-1"
              >
                Limpar período
              </button>
            ) : null}
          </div>
          <div>
            <Calendar
              mode="range"
              numberOfMonths={isWide ? 2 : 1}
              selected={toRange(from, to)}
              onSelect={handleRangeSelect}
              defaultMonth={from ? parseISO(from) : new Date()}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
