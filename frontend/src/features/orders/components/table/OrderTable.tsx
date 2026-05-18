import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { OrderResponse } from "@order-hub/schemas";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { SortableColumn } from "./columns";
import { ORDER_COLUMNS } from "./columns";
import { OrderTableRow } from "./OrderTableRow";

export type SortDirection = "asc" | "desc";

export interface SortState {
  by: SortableColumn;
  dir: SortDirection;
}

interface OrderTableProps {
  orders: OrderResponse[];
  sort: SortState;
  onSortChange: (key: SortableColumn) => void;
  onRowSelect: (id: number) => void;
}

export function OrderTable({
  orders,
  sort,
  onSortChange,
  onRowSelect,
}: OrderTableProps) {
  return (
    <div className="rounded-md border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            {ORDER_COLUMNS.map((col) => {
              const isActive = col.sortable && sort.by === col.sortKey;
              const Icon = isActive
                ? sort.dir === "asc"
                  ? ArrowUp
                  : ArrowDown
                : ArrowUpDown;
              return (
                <TableHead
                  key={col.key}
                  className={cn(col.align === "right" && "text-right")}
                >
                  {col.sortable && col.sortKey ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(col.sortKey!)}
                      className={cn(
                        "inline-flex items-center gap-1 text-xs font-medium",
                        isActive
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {col.label}
                      <Icon className="h-3 w-3" />
                    </button>
                  ) : (
                    col.label
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <OrderTableRow
              key={order.id}
              order={order}
              onSelect={onRowSelect}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
