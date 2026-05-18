import { Suspense, lazy } from "react";
import { RecentActivity } from "@/features/orders/components/activity/RecentActivity";
import { ChartFallback } from "@/features/orders/components/charts/ChartFallback";
import { StatsCardsRow } from "@/features/orders/components/stats/StatsCardsRow";
import { useOrderAnalytics } from "@/features/orders/hooks/useOrderAnalytics";

// Recharts é a maior dep do bundle (~80KB gz). Lazy-loading isola num chunk
// separado, mantendo a primeira paint mais leve. As stats + activity recente
// renderizam imediatamente; charts chegam após o chunk baixar.
const OrdersPerDayChart = lazy(() =>
  import("@/features/orders/components/charts/OrdersPerDayChart").then((m) => ({
    default: m.OrdersPerDayChart,
  })),
);
const ConfidenceDonutChart = lazy(() =>
  import("@/features/orders/components/charts/ConfidenceDonutChart").then(
    (m) => ({ default: m.ConfidenceDonutChart }),
  ),
);
const StatusDistributionChart = lazy(() =>
  import("@/features/orders/components/charts/StatusDistributionChart").then(
    (m) => ({ default: m.StatusDistributionChart }),
  ),
);
const TopClientesChart = lazy(() =>
  import("@/features/orders/components/charts/TopClientesChart").then((m) => ({
    default: m.TopClientesChart,
  })),
);
const TopProdutosChart = lazy(() =>
  import("@/features/orders/components/charts/TopProdutosChart").then((m) => ({
    default: m.TopProdutosChart,
  })),
);

export function DashboardPage() {
  const { data, isLoading } = useOrderAnalytics();

  return (
    <div className="space-y-6">
      <StatsCardsRow />

      {/* Linha principal: Pedidos por dia (2/3) + Atividade recente (1/3). */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Suspense fallback={<ChartFallback height={320} />}>
            <OrdersPerDayChart
              data={data?.ordersPerDay}
              isLoading={isLoading}
            />
          </Suspense>
        </div>
        <div className="lg:col-span-1">
          <RecentActivity orders={data?.recentOrders} isLoading={isLoading} />
        </div>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2">
            <ChartFallback />
            <ChartFallback />
          </div>
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          <ConfidenceDonutChart
            data={data?.confidenceDistribution}
            isLoading={isLoading}
          />
          <StatusDistributionChart
            data={data?.statusDistribution}
            isLoading={isLoading}
          />
        </div>
      </Suspense>

      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2">
            <ChartFallback />
            <ChartFallback />
          </div>
        }
      >
        <div className="grid gap-6 md:grid-cols-2">
          <TopClientesChart data={data?.topClientes} isLoading={isLoading} />
          <TopProdutosChart data={data?.topProdutos} isLoading={isLoading} />
        </div>
      </Suspense>
    </div>
  );
}
