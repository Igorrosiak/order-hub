import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { SortableColumn } from "../components/table/columns";
import type { SortState } from "../components/table/OrderTable";

const VALID_KEYS = new Set<SortableColumn>([
  "id",
  "cliente",
  "itens",
  "data_entrega",
  "createdAt",
]);

const DEFAULT_SORT: SortState = { by: "createdAt", dir: "desc" };

function isSortableColumn(v: string | null): v is SortableColumn {
  return v !== null && VALID_KEYS.has(v as SortableColumn);
}

export function useOrderSort() {
  const [searchParams, setSearchParams] = useSearchParams();

  const sort = useMemo<SortState>(() => {
    const by = searchParams.get("sortBy");
    const dir = searchParams.get("sortDir");
    return {
      by: isSortableColumn(by) ? by : DEFAULT_SORT.by,
      dir: dir === "asc" ? "asc" : "desc",
    };
  }, [searchParams]);

  const toggleSort = useCallback(
    (key: SortableColumn) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          const currentBy = params.get("sortBy");
          const currentDir = params.get("sortDir");
          // Cycle: asc → desc → asc (no third "off" state — keeps it predictable).
          const nextDir =
            currentBy === key && currentDir === "asc" ? "desc" : "asc";
          params.set("sortBy", key);
          params.set("sortDir", nextDir);
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return { sort, toggleSort };
}
