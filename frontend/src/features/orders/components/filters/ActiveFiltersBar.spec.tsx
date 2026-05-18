import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { OrderFilters } from "../../hooks/useOrderFilters";
import { ActiveFiltersBar } from "./ActiveFiltersBar";

const EMPTY: OrderFilters = {
  search: "",
  status: [],
  confidence: [],
  deliveryFrom: null,
  deliveryTo: null,
};

describe("ActiveFiltersBar", () => {
  it("não renderiza nada quando não há filtros ativos", () => {
    const { container } = render(
      <ActiveFiltersBar filters={EMPTY} setFilters={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renderiza um chip para search com texto entre aspas", () => {
    render(
      <ActiveFiltersBar
        filters={{ ...EMPTY, search: "leite" }}
        setFilters={vi.fn()}
      />,
    );
    expect(screen.getByText('Busca: "leite"')).toBeInTheDocument();
  });

  it("renderiza UM chip POR VALOR em multi-select status", () => {
    render(
      <ActiveFiltersBar
        filters={{
          ...EMPTY,
          status: ["estruturado", "aguardando_clarificacao"],
        }}
        setFilters={vi.fn()}
      />,
    );
    expect(screen.getByText("Status: Estruturado")).toBeInTheDocument();
    expect(screen.getByText("Status: A revisar")).toBeInTheDocument();
  });

  it("renderiza um chip por confidence selecionado", () => {
    render(
      <ActiveFiltersBar
        filters={{ ...EMPTY, confidence: ["alta", "baixa"] }}
        setFilters={vi.fn()}
      />,
    );
    expect(screen.getByText("Confiança: Alta")).toBeInTheDocument();
    expect(screen.getByText("Confiança: Baixa")).toBeInTheDocument();
  });

  it("renderiza UM chip único para o range de data", () => {
    render(
      <ActiveFiltersBar
        filters={{
          ...EMPTY,
          deliveryFrom: "2026-05-10",
          deliveryTo: "2026-05-31",
        }}
        setFilters={vi.fn()}
      />,
    );
    expect(
      screen.getByText(/Entrega: 10 mai.*→.*31 mai/),
    ).toBeInTheDocument();
  });

  it("'de X' quando só from preenchido", () => {
    render(
      <ActiveFiltersBar
        filters={{ ...EMPTY, deliveryFrom: "2026-05-10" }}
        setFilters={vi.fn()}
      />,
    );
    expect(screen.getByText(/Entrega: de 10 mai/)).toBeInTheDocument();
  });

  it("X de um chip de status remove só aquele valor", async () => {
    const user = userEvent.setup();
    const setFilters = vi.fn();
    render(
      <ActiveFiltersBar
        filters={{
          ...EMPTY,
          status: ["estruturado", "aguardando_clarificacao"],
        }}
        setFilters={setFilters}
      />,
    );
    await user.click(
      screen.getByLabelText(/Remover filtro Status: Estruturado/i),
    );
    expect(setFilters).toHaveBeenCalledWith(
      expect.objectContaining({ status: ["aguardando_clarificacao"] }),
    );
  });

  it("X do chip de search limpa o termo de busca", async () => {
    const user = userEvent.setup();
    const setFilters = vi.fn();
    render(
      <ActiveFiltersBar
        filters={{ ...EMPTY, search: "leite" }}
        setFilters={setFilters}
      />,
    );
    await user.click(screen.getByLabelText(/Remover filtro Busca:/i));
    expect(setFilters).toHaveBeenCalledWith(
      expect.objectContaining({ search: "" }),
    );
  });

  it("X do chip de data range zera deliveryFrom e deliveryTo", async () => {
    const user = userEvent.setup();
    const setFilters = vi.fn();
    render(
      <ActiveFiltersBar
        filters={{
          ...EMPTY,
          deliveryFrom: "2026-05-10",
          deliveryTo: "2026-05-31",
        }}
        setFilters={setFilters}
      />,
    );
    await user.click(screen.getByLabelText(/Remover filtro Entrega:/i));
    expect(setFilters).toHaveBeenCalledWith(
      expect.objectContaining({ deliveryFrom: null, deliveryTo: null }),
    );
  });

  it("não renderiza mais o botão 'Limpar tudo' (responsabilidade do OrderFiltersBar)", () => {
    render(
      <ActiveFiltersBar
        filters={{ ...EMPTY, search: "x", status: ["estruturado"] }}
        setFilters={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: /Limpar tudo/i }),
    ).not.toBeInTheDocument();
  });
});
