import { useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { OrderForm } from "./OrderForm";

interface NewOrderDialogProps {
  trigger?: ReactNode;
}

export function NewOrderDialog({ trigger }: NewOrderDialogProps) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus className="h-4 w-4" />
            Novo pedido
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo pedido</DialogTitle>
          <DialogDescription>
            Descreva em texto livre ou por voz.
          </DialogDescription>
        </DialogHeader>
        <OrderForm
          onCreated={(order) => {
            setOpen(false);
            if (order.status === "aguardando_clarificacao") {
              navigate(`/orders/${order.id}`);
            }
            // Caso contrário, a invalidação no useCreateOrder atualiza
            // a tabela + stats + analytics sem precisar navegar.
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
