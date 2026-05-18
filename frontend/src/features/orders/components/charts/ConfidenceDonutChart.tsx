import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { OrderAnalytics } from "@order-hub/schemas";
import { ChartCard } from "./ChartCard";
import {
  CHART_COLORS,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from "./chart-colors";

interface ConfidenceDonutChartProps {
  data?: OrderAnalytics["confidenceDistribution"];
  isLoading?: boolean;
}

export function ConfidenceDonutChart({
  data,
  isLoading,
}: ConfidenceDonutChartProps) {
  const slices = data
    ? [
        { name: "Alta", value: data.alta, color: CHART_COLORS.success },
        { name: "Média", value: data.media, color: CHART_COLORS.warning },
        { name: "Baixa", value: data.baixa, color: CHART_COLORS.destructive },
      ].filter((s) => s.value > 0)
    : [];
  const isEmpty = !isLoading && slices.length === 0;

  return (
    <ChartCard
      title="Confiança da extração"
      description="Como o LLM avalia a qualidade dos pedidos"
      isLoading={isLoading}
      isEmpty={isEmpty}
    >
      {slices.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="80%"
              paddingAngle={2}
              stroke={CHART_COLORS.background}
              strokeWidth={2}
            >
              {slices.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              formatter={(value, name) => [String(value), name]}
            />
            <Legend
              verticalAlign="bottom"
              iconSize={10}
              wrapperStyle={{ fontSize: "0.75rem" }}
            />
          </PieChart>
        </ResponsiveContainer>
      ) : null}
    </ChartCard>
  );
}
