import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NoResultsProps {
  onClear?: () => void;
}

export function NoResults({ onClear }: NoResultsProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <SearchX className="h-8 w-8 text-muted-foreground" />
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Nenhum pedido encontrado</h3>
        <p className="text-xs text-muted-foreground">
          Tente ajustar a busca ou limpar os filtros.
        </p>
      </div>
      {onClear ? (
        <Button variant="outline" size="sm" onClick={onClear}>
          Limpar filtros
        </Button>
      ) : null}
    </div>
  );
}
