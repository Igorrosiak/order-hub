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

interface StatusDistributionChartProps {
  data?: OrderAnalytics["statusDistribution"];
  isLoading?: boolean;
}

export function StatusDistributionChart({
  data,
  isLoading,
}: StatusDistributionChartProps) {
  const slices = data
    ? [
        {
          name: "Estruturado",
          value: data.estruturado,
          color: CHART_COLORS.success,
        },
        {
          name: "A revisar",
          value: data.aguardando_clarificacao,
          color: CHART_COLORS.warning,
        },
        {
          name: "Mal estruturado",
          value: data.pendente_revisao,
          color: CHART_COLORS.destructive,
        },
      ].filter((s) => s.value > 0)
    : [];
  const isEmpty = !isLoading && slices.length === 0;

  return (
    <ChartCard
      title="Distribuição por status"
      description="Saúde atual do pipeline"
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
