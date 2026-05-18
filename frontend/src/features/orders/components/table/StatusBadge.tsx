import type { OrderStatus } from "@order-hub/schemas";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<OrderStatus, string> = {
  pendente_revisao: "Mal estruturado",
  estruturado: "Estruturado",
  aguardando_clarificacao: "A revisar",
};

const STATUS_VARIANT: Record<
  OrderStatus,
  "success" | "warning" | "destructive"
> = {
  pendente_revisao: "destructive",
  estruturado: "success",
  aguardando_clarificacao: "warning",
};

interface StatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const variant = STATUS_VARIANT[status];
  return (
    <Badge variant={variant} className={cn(className)}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}

export function statusLabel(status: OrderStatus): string {
  return STATUS_LABEL[status];
}
