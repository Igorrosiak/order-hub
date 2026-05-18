import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import type { ComponentProps } from "react";
import { ptBR } from "date-fns/locale/pt-BR";
import { cn } from "@/lib/utils";

type CalendarProps = ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={ptBR}
      showOutsideDays={showOutsideDays}
      className={cn("p-2", className)}
      classNames={{
        months: "flex flex-col gap-4 sm:flex-row",
        month: "space-y-3",
        month_caption:
          "flex justify-center items-center h-8 text-sm font-medium",
        caption_label: "text-sm font-medium",
        nav: "flex items-center gap-1 absolute right-2 top-2",
        button_previous: cn(
          "inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-accent hover:text-accent-foreground",
        ),
        button_next: cn(
          "inline-flex items-center justify-center h-7 w-7 rounded-md border border-border bg-background hover:bg-accent hover:text-accent-foreground",
        ),
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex",
        weekday:
          "text-muted-foreground rounded-md w-9 text-[0.7rem] font-normal",
        week: "flex w-full mt-1",
        day: "relative p-0 text-center text-sm focus-within:relative focus-within:z-20",
        day_button: cn(
          "inline-flex items-center justify-center h-9 w-9 rounded-md text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-selected:opacity-100",
        ),
        selected: "bg-primary text-primary-foreground hover:bg-primary",
        today: "ring-1 ring-ring",
        outside: "text-muted-foreground/50",
        disabled: "text-muted-foreground/40 cursor-not-allowed",
        range_start:
          "bg-primary text-primary-foreground rounded-l-md [&_button]:bg-primary [&_button]:text-primary-foreground",
        range_end:
          "bg-primary text-primary-foreground rounded-r-md [&_button]:bg-primary [&_button]:text-primary-foreground",
        range_middle:
          "bg-accent text-accent-foreground [&_button]:rounded-none [&_button]:bg-transparent [&_button]:hover:bg-accent/80",
        hidden: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          ),
      }}
      {...props}
    />
  );
}
