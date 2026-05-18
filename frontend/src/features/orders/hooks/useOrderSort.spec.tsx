import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useOrderSort } from "./useOrderSort";

function wrapper(initialEntries: string[]) {
  return ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
  );
}

describe("useOrderSort", () => {
  function useSortWithLocation() {
    const sort = useOrderSort();
    const location = useLocation();
    return { ...sort, location };
  }

  it("default = { by: 'createdAt', dir: 'desc' } sem params", () => {
    const { result } = renderHook(() => useOrderSort(), {
      wrapper: wrapper(["/"]),
    });
    expect(result.current.sort).toEqual({ by: "createdAt", dir: "desc" });
  });

  it("lê sortBy + sortDir da URL", () => {
    const { result } = renderHook(() => useOrderSort(), {
      wrapper: wrapper(["/?sortBy=cliente&sortDir=asc"]),
    });
    expect(result.current.sort).toEqual({ by: "cliente", dir: "asc" });
  });

  it("ignora sortBy inválido cai pro default", () => {
    const { result } = renderHook(() => useOrderSort(), {
      wrapper: wrapper(["/?sortBy=hackzao&sortDir=asc"]),
    });
    expect(result.current.sort.by).toBe("createdAt");
  });

  it("sortDir != asc é normalizado pra desc", () => {
    const { result } = renderHook(() => useOrderSort(), {
      wrapper: wrapper(["/?sortBy=id&sortDir=ascending"]),
    });
    expect(result.current.sort.dir).toBe("desc");
  });

  it("toggleSort(key) escreve sortBy=key&sortDir=asc inicialmente", () => {
    const { result } = renderHook(() => useSortWithLocation(), {
      wrapper: wrapper(["/"]),
    });
    act(() => {
      result.current.toggleSort("cliente");
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("sortBy")).toBe("cliente");
    expect(params.get("sortDir")).toBe("asc");
  });

  it("toggleSort no mesmo key inverte asc → desc", () => {
    const { result } = renderHook(() => useSortWithLocation(), {
      wrapper: wrapper(["/?sortBy=cliente&sortDir=asc"]),
    });
    act(() => {
      result.current.toggleSort("cliente");
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("sortDir")).toBe("desc");
  });

  it("toggleSort no mesmo key volta desc → asc (ciclo binário, sem 'off')", () => {
    const { result } = renderHook(() => useSortWithLocation(), {
      wrapper: wrapper(["/?sortBy=cliente&sortDir=desc"]),
    });
    act(() => {
      result.current.toggleSort("cliente");
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("sortDir")).toBe("asc");
  });

  it("toggleSort em key diferente inicia em asc", () => {
    const { result } = renderHook(() => useSortWithLocation(), {
      wrapper: wrapper(["/?sortBy=cliente&sortDir=desc"]),
    });
    act(() => {
      result.current.toggleSort("itens");
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("sortBy")).toBe("itens");
    expect(params.get("sortDir")).toBe("asc");
  });

  it("preserva outros params (search) ao trocar sort", () => {
    const { result } = renderHook(() => useSortWithLocation(), {
      wrapper: wrapper(["/?search=carlos"]),
    });
    act(() => {
      result.current.toggleSort("cliente");
    });
    const params = new URLSearchParams(result.current.location.search);
    expect(params.get("search")).toBe("carlos");
  });
});
