import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useOrderFilters } from "./useOrderFilters";

function wrapper(initialEntries: string[]) {
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
  );
}

describe("useOrderFilters — leitura da URL", () => {
  it("devolve filtros vazios sem params", () => {
    const { result } = renderHook(() => useOrderFilters(), {
      wrapper: wrapper(["/"]),
    });
    expect(result.current.filters).toEqual({
      search: "",
      status: [],
      confidence: [],
      deliveryFrom: null,
      deliveryTo: null,
    });
    expect(result.current.isActive).toBe(false);
  });

  it("parse de search", () => {
    const { result } = renderHook(() => useOrderFilters(), {
      wrapper: wrapper(["/?search=leite"]),
    });
    expect(result.current.filters.search).toBe("leite");
    expect(result.current.isActive).toBe(true);
  });

  it("parse de status CSV ignorando valores inválidos", () => {
    const { result } = renderHook(() => useOrderFilters(), {
      wrapper: wrapper(["/?status=estruturado,inexistente,pendente_revisao"]),
    });
    expect(result.current.filters.status).toEqual([
      "estruturado",
      "pendente_revisao",
    ]);
  });

  it("parse de confidence CSV", () => {
    const { result } = renderHook(() => useOrderFilters(), {
      wrapper: wrapper(["/?confidence=alta,media"]),
    });
    expect(result.current.filters.confidence).toEqual(["alta", "media"]);
  });

  it("parse de from/to válidas (YYYY-MM-DD)", () => {
    const { result } = renderHook(() => useOrderFilters(), {
      wrapper: wrapper(["/?from=2026-05-01&to=2026-05-31"]),
    });
    expect(result.current.filters.deliveryFrom).toBe("2026-05-01");
    expect(result.current.filters.deliveryTo).toBe("2026-05-31");
  });

  it("ignora datas mal formatadas", () => {
    const { result } = renderHook(() => useOrderFilters(), {
      wrapper: wrapper(["/?from=banana&to=2026/05/31"]),
    });
    expect(result.current.filters.deliveryFrom).toBeNull();
    expect(result.current.filters.deliveryTo).toBeNull();
  });
});

describe("useOrderFilters — setFilters atualiza a URL", () => {
  function useFiltersWithLocation() {
    const filters = useOrderFilters();
    const location = useLocation();
    return { ...filters, location };
  }

  it("setFilters({search}) escreve ?search=", () => {
    const { result } = renderHook(() => useFiltersWithLocation(), {
      wrapper: wrapper(["/"]),
    });
    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        search: "Carlos",
      });
    });
    expect(result.current.location.search).toBe("?search=Carlos");
  });

  it("setFilters com search vazio remove o param", () => {
    const { result } = renderHook(() => useFiltersWithLocation(), {
      wrapper: wrapper(["/?search=Carlos"]),
    });
    act(() => {
      result.current.setFilters({ ...result.current.filters, search: "" });
    });
    expect(result.current.location.search).toBe("");
  });

  it("setFilters serializa status como CSV", () => {
    const { result } = renderHook(() => useFiltersWithLocation(), {
      wrapper: wrapper(["/"]),
    });
    act(() => {
      result.current.setFilters({
        ...result.current.filters,
        status: ["estruturado", "pendente_revisao"],
      });
    });
    expect(decodeURIComponent(result.current.location.search)).toBe(
      "?status=estruturado,pendente_revisao",
    );
  });

  it("reset() limpa todos os params de filtro", () => {
    const { result } = renderHook(() => useFiltersWithLocation(), {
      wrapper: wrapper([
        "/?search=x&status=estruturado&confidence=alta&from=2026-05-01&to=2026-05-31",
      ]),
    });
    expect(result.current.isActive).toBe(true);
    act(() => {
      result.current.reset();
    });
    expect(result.current.location.search).toBe("");
    expect(result.current.isActive).toBe(false);
  });

  it("reset() preserva params não-de-filtro (ex: sortBy)", () => {
    const { result } = renderHook(() => useFiltersWithLocation(), {
      wrapper: wrapper(["/?search=x&sortBy=cliente&sortDir=asc"]),
    });
    act(() => {
      result.current.reset();
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("sortBy")).toBe("cliente");
    expect(params.get("sortDir")).toBe("asc");
    expect(params.get("search")).toBeNull();
  });
});
