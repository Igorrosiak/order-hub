import { memo } from "react";
import type { OrderResponse } from "@order-hub/schemas";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { hasCustomer } from "../../lib/customer";
import { ConfidenceBadge } from "./ConfidenceBadge";
import { StatusBadge } from "./StatusBadge";

interface OrderTableRowProps {
  order: OrderResponse;
  onSelect: (id: number) => void;
}

function OrderTableRowImpl({ order, onSelect }: OrderTableRowProps) {
  return (
    <TableRow
      onClick={() => onSelect(order.id)}
      className="cursor-pointer"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(order.id);
        }
      }}
    >
      <TableCell className="font-mono text-xs text-muted-foreground">
        #{order.id}
      </TableCell>
      <TableCell
        className={cn(
          "font-medium",
          !hasCustomer(order.cliente) &&
            "italic text-muted-foreground font-normal",
        )}
      >
        {hasCustomer(order.cliente) ? order.cliente : "não informado"}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {order.itens.length}
      </TableCell>
      <TableCell>{formatDate(order.data_entrega)}</TableCell>
      <TableCell>
        <StatusBadge status={order.status} />
      </TableCell>
      <TableCell>
        <ConfidenceBadge confidence={order.confidence} />
      </TableCell>
      <TableCell className="text-muted-foreground">
        {formatDateTime(order.createdAt)}
      </TableCell>
    </TableRow>
  );
}

export const OrderTableRow = memo(OrderTableRowImpl);
