import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { OrderDetail } from "@/features/orders/components/OrderDetail";

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const numericId = id ? Number(id) : NaN;
  const isValid = Number.isInteger(numericId) && numericId > 0;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/orders">
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Link>
      </Button>

      {isValid ? (
        <OrderDetail id={numericId} />
      ) : (
        <Alert variant="destructive">
          <AlertDescription>ID de pedido inválido.</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
