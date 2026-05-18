import {
  AlertCircle,
  CheckCircle2,
  MessageCircleQuestion,
  Package,
} from "lucide-react";
import { useOrderStats } from "../../hooks/useOrderStats";
import { StatCard, type Delta } from "./StatCard";

const formatCountDelta = (v: number) => (v > 0 ? `+${v}` : String(v));

export function StatsCardsRow() {
  const { data, isLoading } = useOrderStats();
  const deltas = data?.deltas;

  const deltaOf = (
    key: keyof Omit<NonNullable<typeof deltas>, "averageConfidence">,
  ): Delta | undefined =>
    deltas ? { value: deltas[key], format: formatCountDelta } : undefined;

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard
        label="Total"
        value={data?.total ?? 0}
        icon={Package}
        isLoading={isLoading}
        delta={deltaOf("total")}
      />
      <StatCard
        label="Estruturados"
        value={data?.structured ?? 0}
        icon={CheckCircle2}
        tone="success"
        isLoading={isLoading}
        delta={deltaOf("structured")}
      />
      <StatCard
        label="A revisar"
        value={data?.awaiting ?? 0}
        icon={MessageCircleQuestion}
        tone="warning"
        isLoading={isLoading}
        delta={deltaOf("awaiting")}
      />
      <StatCard
        label="Mal estruturados"
        value={data?.pendingReview ?? 0}
        icon={AlertCircle}
        tone="muted"
        isLoading={isLoading}
        delta={deltaOf("pendingReview")}
      />
    </div>
  );
}
