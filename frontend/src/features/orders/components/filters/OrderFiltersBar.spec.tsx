import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { OrderFilters } from "../../hooks/useOrderFilters";
import { OrderFiltersBar } from "./OrderFiltersBar";

const EMPTY: OrderFilters = {
  search: "",
  status: [],
  confidence: [],
  deliveryFrom: null,
  deliveryTo: null,
};

describe("OrderFiltersBar", () => {
  it("renderiza botões de filtro com labels base", () => {
    render(
      <OrderFiltersBar
        filters={EMPTY}
        setFilters={vi.fn()}
        onReset={vi.fn()}
        isActive={false}
      />,
    );
    expect(screen.getByRole("button", { name: /Status/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Confiança/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Período de entrega/i }),
    ).toBeInTheDocument();
  });

  it("mostra contagem nos botões quando há seleção", () => {
    render(
      <OrderFiltersBar
        filters={{ ...EMPTY, status: ["estruturado", "pendente_revisao"] }}
        setFilters={vi.fn()}
        onReset={vi.fn()}
        isActive
      />,
    );
    expect(
      screen.getByRole("button", { name: /Status · 2/ }),
    ).toBeInTheDocument();
  });

  it("não mostra botão 'Limpar' (reset) quando isActive=false", () => {
    render(
      <OrderFiltersBar
        filters={EMPTY}
        setFilters={vi.fn()}
        onReset={vi.fn()}
        isActive={false}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Limpar" }),
    ).not.toBeInTheDocument();
  });

  it("mostra 'Limpar' quando isActive=true e dispara onReset", async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(
      <OrderFiltersBar
        filters={{ ...EMPTY, status: ["estruturado"] }}
        setFilters={vi.fn()}
        onReset={onReset}
        isActive
      />,
    );
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
