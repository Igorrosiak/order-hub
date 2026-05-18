import { useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import type { OrderListQuery } from "@order-hub/schemas";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { humanizeError } from "@/lib/error-messages";
import { EmptyOrders } from "@/features/orders/components/empty/EmptyOrders";
import { NoResults } from "@/features/orders/components/empty/NoResults";
import { ActiveFiltersBar } from "@/features/orders/components/filters/ActiveFiltersBar";
import { OrderFiltersBar } from "@/features/orders/components/filters/OrderFiltersBar";
import { NewOrderDialog } from "@/features/orders/components/NewOrderDialog";
import { OrderTable } from "@/features/orders/components/table/OrderTable";
import { OrderTableSkeleton } from "@/features/orders/components/table/OrderTableSkeleton";
import { Pagination } from "@/features/orders/components/table/Pagination";
import { useOrderFilters } from "@/features/orders/hooks/useOrderFilters";
import { useOrderPage } from "@/features/orders/hooks/useOrderPage";
import { useOrders } from "@/features/orders/hooks/useOrders";
import { useOrderSort } from "@/features/orders/hooks/useOrderSort";

export function OrdersPage() {
  const navigate = useNavigate();
  const { filters, setFilters, reset, isActive } = useOrderFilters();
  const { sort, toggleSort } = useOrderSort();
  const { page, setPage } = useOrderPage();

  // Identidade serializável de filtros+sort — pra detectar mudança e resetar página
  const filterSortKey = useMemo(
    () => JSON.stringify({ filters, sort }),
    [filters, sort],
  );
  const prevFilterSortKey = useRef(filterSortKey);
  useEffect(() => {
    if (filterSortKey !== prevFilterSortKey.current) {
      prevFilterSortKey.current = filterSortKey;
      if (page !== 1) setPage(1);
    }
  }, [filterSortKey, page, setPage]);

  const query = useMemo<OrderListQuery>(
    () => ({
      ...(filters.search && { search: filters.search }),
      ...(filters.status.length > 0 && { status: filters.status }),
      ...(filters.confidence.length > 0 && { confidence: filters.confidence }),
      ...(filters.deliveryFrom && { from: filters.deliveryFrom }),
      ...(filters.deliveryTo && { to: filters.deliveryTo }),
      sortBy: sort.by,
      sortDir: sort.dir,
      page,
    }),
    [filters, sort, page],
  );

  const { data, isLoading, isError, error } = useOrders(query);
  const orders = data?.orders ?? [];
  const totalPages = data?.totalPages ?? 0;
  const isEmpty = !isLoading && orders.length === 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Pedidos</CardTitle>
            <NewOrderDialog />
          </div>
          <OrderFiltersBar
            filters={filters}
            setFilters={setFilters}
            onReset={reset}
            isActive={isActive}
          />
          <ActiveFiltersBar filters={filters} setFilters={setFilters} />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <OrderTableSkeleton />
          ) : isError ? (
            <Alert variant="destructive">
              <AlertDescription>{humanizeError(error)}</AlertDescription>
            </Alert>
          ) : isEmpty ? (
            isActive ? (
              <NoResults onClear={reset} />
            ) : (
              <EmptyOrders />
            )
          ) : (
            <>
              <OrderTable
                orders={orders}
                sort={sort}
                onSortChange={toggleSort}
                onRowSelect={(id) => navigate(`/orders/${id}`)}
              />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
