import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import {
  CartesianGrid,
  Line,
  LineChart,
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

interface OrdersPerDayChartProps {
  data?: OrderAnalytics["ordersPerDay"];
  isLoading?: boolean;
}

export function OrdersPerDayChart({ data, isLoading }: OrdersPerDayChartProps) {
  const isEmpty = !isLoading && (!data || data.length === 0);
  return (
    <ChartCard
      title="Pedidos por dia"
      description="Últimos 30 dias"
      isLoading={isLoading}
      isEmpty={isEmpty}
      height={320}
    >
      {data && data.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={CHART_COLORS.border}
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tickFormatter={(d: string) =>
                format(parseISO(d), "dd/MM", { locale: ptBR })
              }
              stroke={CHART_COLORS.muted}
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              allowDecimals={false}
              stroke={CHART_COLORS.muted}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={32}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              itemStyle={TOOLTIP_ITEM_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              labelFormatter={(d) =>
                format(parseISO(d as string), "dd 'de' MMMM", { locale: ptBR })
              }
              formatter={(value) => [String(value), "Pedidos"]}
            />
            <Line
              type="monotone"
              dataKey="count"
              stroke={CHART_COLORS.primary}
              strokeWidth={2}
              dot={{ r: 3, fill: CHART_COLORS.primary }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : null}
    </ChartCard>
  );
}
