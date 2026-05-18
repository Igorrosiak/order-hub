import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Estado da página atual via URL (`?page=N`). 1-indexed. Default = 1.
 * Mantém shareable links + reset-on-refresh consistente com o resto dos filtros.
 */
export function useOrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const page = useMemo(() => {
    const raw = searchParams.get("page");
    const parsed = raw ? Number.parseInt(raw, 10) : 1;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }, [searchParams]);

  const setPage = useCallback(
    (next: number) => {
      const clamped = Math.max(1, Math.floor(next));
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          if (clamped <= 1) params.delete("page");
          else params.set("page", String(clamped));
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return { page, setPage };
}
