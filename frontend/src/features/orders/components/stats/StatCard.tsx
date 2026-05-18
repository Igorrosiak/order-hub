import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Tone = "default" | "success" | "warning" | "muted";

const TONE_CLASSES: Record<Tone, string> = {
  default: "text-foreground bg-muted",
  success: "text-success bg-success/10",
  warning: "text-warning bg-warning/10",
  muted: "text-muted-foreground bg-muted",
};

export interface Delta {
  /** Valor numérico do delta (positivo, negativo ou zero). null = sem comparação. */
  value: number | null;
  /** Como formatar pra display, ex: "+5", "+12%", "+5pp" */
  format: (v: number) => string;
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: Tone;
  isLoading?: boolean;
  delta?: Delta;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "default",
  isLoading,
  delta,
}: StatCardProps) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-full",
            TONE_CLASSES[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{label}</p>
          {isLoading ? (
            <Skeleton className="mt-1 h-6 w-12" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <p className="text-xl font-semibold leading-tight tabular-nums">
                {value}
              </p>
              {delta ? <DeltaIndicator delta={delta} /> : null}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function DeltaIndicator({ delta }: { delta: Delta }) {
  if (delta.value === null || delta.value === 0) return null;
  const positive = delta.value > 0;
  const Icon = positive ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[0.7rem] font-medium tabular-nums",
        positive ? "text-success" : "text-destructive",
      )}
      title="vs período anterior (30d)"
    >
      <Icon className="h-3 w-3" />
      {delta.format(delta.value)}
    </span>
  );
}
