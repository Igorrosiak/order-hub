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

interface TopClientesChartProps {
  data?: OrderAnalytics["topClientes"];
  isLoading?: boolean;
}

export function TopClientesChart({ data, isLoading }: TopClientesChartProps) {
  const isEmpty = !isLoading && (!data || data.length === 0);
  return (
    <ChartCard
      title="Top clientes"
      description="Top 10 por número de pedidos"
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
              dataKey="cliente"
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
              fill={CHART_COLORS.primary}
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : null}
    </ChartCard>
  );
}
