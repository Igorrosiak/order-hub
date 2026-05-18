import { Calendar, Package, User } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { humanizeError } from "@/lib/error-messages";
import { formatDate, formatDateTime, formatItemQuantity } from "@/lib/format";
import { useOrder } from "../hooks/useOrder";
import { hasCustomer } from "../lib/customer";
import { filterStaleWarnings } from "../lib/warnings";
import { ClarificationPanel } from "./ClarificationPanel";
import { OrderWarnings } from "./OrderWarnings";

interface OrderDetailProps {
  id: number;
}

export function OrderDetail({ id }: OrderDetailProps) {
  const { data: order, isLoading, isError, error } = useOrder(id);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{humanizeError(error)}</AlertDescription>
      </Alert>
    );
  }

  if (!order) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle>Pedido #{order.id}</CardTitle>
            <CardDescription>
              Criado em {formatDateTime(order.createdAt)}
            </CardDescription>
          </div>
          <OrderWarnings
            confidence={order.confidence}
            warnings={filterStaleWarnings(order, order.warnings)}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-2 text-sm">
            <User className="mt-0.5 h-4 w-4 text-muted-foreground shrink-0" />
            <div>
              <dt className="text-xs text-muted-foreground">Cliente</dt>
              <dd className="font-medium">
                {hasCustomer(order.cliente) ? (
                  order.cliente
                ) : (
                  <span className="text-muted-foreground italic">
                    não informado
                  </span>
                )}
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-2 text-sm">
            <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground shrink-0" />
            <div>
              <dt className="text-xs text-muted-foreground">Data de entrega</dt>
              <dd className="font-medium">
                {formatDate(order.data_entrega)}
                {order.data_entrega_raw &&
                order.data_entrega_raw !== order.data_entrega ? (
                  <span className="ml-1 text-xs text-muted-foreground">
                    (“{order.data_entrega_raw}”)
                  </span>
                ) : null}
              </dd>
            </div>
          </div>
        </dl>

        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-medium">
            <Package className="h-4 w-4 text-muted-foreground" />
            Itens
          </h3>
          <ul className="divide-y divide-border rounded-md border border-border text-sm overflow-hidden">
            {order.itens.map((item, idx) => (
              <li
                key={`${item.produto}-${idx}`}
                className="flex items-start justify-between gap-2 px-4 py-2"
              >
                <div>
                  <p className="font-medium">{item.produto}</p>
                  {item.observacao ? (
                    <p className="text-xs text-muted-foreground">
                      {item.observacao}
                    </p>
                  ) : null}
                </div>
                <span className="text-sm text-muted-foreground tabular-nums shrink-0">
                  {formatItemQuantity(item.quantidade, item.unidade)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {order.status === "aguardando_clarificacao" &&
        order.clarification_questions.length > 0 ? (
          <ClarificationPanel
            orderId={order.id}
            questions={order.clarification_questions}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
