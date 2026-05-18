import { Link } from "react-router-dom";
import { Inbox, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyOrders() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="rounded-full bg-muted p-4">
        <Inbox className="h-10 w-10 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-semibold">Nenhum pedido ainda</h3>
        <p className="text-sm text-muted-foreground">
          Crie seu primeiro pedido descrevendo-o em texto livre ou por voz.
        </p>
      </div>
      <Button asChild>
        <Link to="/orders/new">
          <Plus className="h-4 w-4" />
          Criar primeiro pedido
        </Link>
      </Button>
    </div>
  );
}
