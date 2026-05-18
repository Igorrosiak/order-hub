import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OrderForm } from "@/features/orders/components/OrderForm";

export function NewOrderPage() {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/orders">
          <ChevronLeft className="h-4 w-4" />
          Voltar
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Novo pedido</CardTitle>
        </CardHeader>
        <CardContent>
          <OrderForm onCreated={(order) => navigate(`/orders/${order.id}`)} />
        </CardContent>
      </Card>
    </div>
  );
}
