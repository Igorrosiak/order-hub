import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { OrderAnalytics } from "@order-hub/schemas";
import { ChartCard } from "./ChartCard";
import {
  CHART_COLORS,
  TOOLTIP_ITEM_STYLE,
  TOOLTIP_LABEL_STYLE,
  TOOLTIP_STYLE,
} from "./chart-colors";

interface TopProdutosChartProps {
  data?: OrderAnalytics["topProdutos"];
  isLoading?: boolean;
}

export function TopProdutosChart({ data, isLoading }: TopProdutosChartProps) {
  const isEmpty = !isLoading && (!data || data.length === 0);
  return (
    <ChartCard
      title="Top produtos"
      description="Top 10 produtos mais pedidos"
      isLoading={isLoading}
      isEmpty={isEmpty}
    >
      {data && data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={CHART_COLORS.border}
              horizontal={false}
            />
            <XAxis
              type="number"
              allowDecimals={false}
              stroke={CHART_COLORS.muted}
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="produto"
              stroke={CHART_COLORS.muted}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={110}
              interval={0}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              formatter={(value) => [String(value), "Pedidos"]}
              cursor={{ fill: CHART_COLORS.muted, fillOpacity: 0.1 }}
            />
            <Bar
              dataKey="count"
              fill={CHART_COLORS.warning}
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : null}
    </ChartCard>
  );
}
