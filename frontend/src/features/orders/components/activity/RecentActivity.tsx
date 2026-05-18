import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";
import { Activity, ChevronRight, Inbox } from "lucide-react";
import { Link } from "react-router-dom";
import type { OrderResponse } from "@order-hub/schemas";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { hasCustomer } from "../../lib/customer";
import { StatusBadge } from "../table/StatusBadge";

interface RecentActivityProps {
  orders?: OrderResponse[];
  isLoading?: boolean;
}

export function RecentActivity({ orders, isLoading }: RecentActivityProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity className="h-4 w-4" />
          Atividade recente
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto pt-0">
        {isLoading ? (
          <RecentActivitySkeleton />
        ) : !orders || orders.length === 0 ? (
          <EmptyRecent />
        ) : (
          <ul className="divide-y divide-border">
            {orders.map((order) => (
              <RecentRow key={order.id} order={order} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function RecentRow({ order }: { order: OrderResponse }) {
  return (
    <li>
      <Link
        to={`/orders/${order.id}`}
        className="group flex items-center gap-2 py-2.5 transition-colors hover:bg-muted/30 rounded-sm -mx-2 px-2"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {hasCustomer(order.cliente) ? (
              order.cliente
            ) : (
              <span>
                Pedido #{order.id}
              </span>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(order.createdAt), {
              locale: ptBR,
              addSuffix: true,
            })}
            {" · "}
            {order.itens.length} item{order.itens.length === 1 ? "" : "s"}
          </p>
        </div>
        <StatusBadge status={order.status} />
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </Link>
    </li>
  );
}

function RecentActivitySkeleton() {
  return (
    <ul className="divide-y divide-border">
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="flex items-center gap-2 py-2.5">
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
        </li>
      ))}
    </ul>
  );
}

function EmptyRecent() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-sm text-muted-foreground">
      <Inbox className="h-7 w-7 opacity-40" />
      Nenhum pedido ainda.
    </div>
  );
}
