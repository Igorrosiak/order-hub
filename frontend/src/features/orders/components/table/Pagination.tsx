import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  // Só renderiza quando faz sentido paginar
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
      <PageInput page={page} totalPages={totalPages} onCommit={onPageChange} />
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Página anterior"
        >
          <ChevronLeft className="h-4 w-4" />
          Anterior
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Próxima página"
        >
          Próximo
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/**
 * Input editável de página com pattern "uncontrolled while typing".
 * O valor digitado vive em local state até `onCommit` (Enter ou blur);
 * isso evita disparar uma busca a cada caractere.
 */
function PageInput({
  page,
  totalPages,
  onCommit,
}: {
  page: number;
  totalPages: number;
  onCommit: (page: number) => void;
}) {
  const [local, setLocal] = useState(String(page));
  const [prevPage, setPrevPage] = useState(page);

  // Sync com mudanças externas (botões Anterior/Próximo, URL navigation).
  // Pattern oficial do React docs — setState durante render.
  if (page !== prevPage) {
    setPrevPage(page);
    setLocal(String(page));
  }

  const commit = () => {
    const parsed = Number.parseInt(local, 10);
    if (!Number.isFinite(parsed)) {
      setLocal(String(page));
      return;
    }
    const clamped = Math.min(Math.max(1, parsed), totalPages);
    setLocal(String(clamped));
    if (clamped !== page) onCommit(clamped);
  };

  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      Página
      <Input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={local}
        onChange={(e) => setLocal(e.target.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        className="h-8 w-16 px-2 text-center tabular-nums"
        aria-label="Número da página"
      />
      de {totalPages}
    </label>
  );
}
