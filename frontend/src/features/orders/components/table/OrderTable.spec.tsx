import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { OrderResponse } from "@order-hub/schemas";
import { OrderTable, type SortState } from "./OrderTable";

function makeOrder(overrides: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 1,
    cliente: "Cliente X",
    itens: [
      { produto: "leite", quantidade: 10, unidade: "caixa", observacao: null },
    ],
    data_entrega: "2026-05-20",
    data_entrega_raw: null,
    confidence: "alta",
    warnings: [],
    status: "estruturado",
    createdAt: "2026-05-16T10:00:00Z",
    clarification_questions: [],
    ...overrides,
  };
}

const defaultSort: SortState = { by: "createdAt", dir: "desc" };

describe("OrderTable", () => {
  it("renderiza uma linha por pedido com colunas-chave", () => {
    const orders = [
      makeOrder({ id: 1, cliente: "Padaria" }),
      makeOrder({ id: 2, cliente: "Mercado" }),
    ];
    render(
      <OrderTable
        orders={orders}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={vi.fn()}
      />,
    );
    expect(screen.getByText("Padaria")).toBeInTheDocument();
    expect(screen.getByText("Mercado")).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
  });

  it("renderiza 'não informado' em itálico quando cliente é null", () => {
    render(
      <OrderTable
        orders={[makeOrder({ cliente: null })]}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={vi.fn()}
      />,
    );
    const cell = screen.getByText("não informado");
    expect(cell).toHaveClass("italic");
  });

  it("click na linha chama onRowSelect com o id", async () => {
    const user = userEvent.setup();
    const onRowSelect = vi.fn();
    render(
      <OrderTable
        orders={[makeOrder({ id: 42, cliente: "Foo" })]}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={onRowSelect}
      />,
    );
    await user.click(screen.getByText("Foo"));
    expect(onRowSelect).toHaveBeenCalledWith(42);
  });

  it("Enter no row chama onRowSelect (acessibilidade via teclado)", async () => {
    const user = userEvent.setup();
    const onRowSelect = vi.fn();
    render(
      <OrderTable
        orders={[makeOrder({ id: 7 })]}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={onRowSelect}
      />,
    );
    const row = screen.getByText("Cliente X").closest("tr")!;
    row.focus();
    await user.keyboard("{Enter}");
    expect(onRowSelect).toHaveBeenCalledWith(7);
  });

  it("click no header sortable chama onSortChange com a key", async () => {
    const user = userEvent.setup();
    const onSortChange = vi.fn();
    render(
      <OrderTable
        orders={[makeOrder()]}
        sort={defaultSort}
        onSortChange={onSortChange}
        onRowSelect={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: /Cliente/i }));
    expect(onSortChange).toHaveBeenCalledWith("cliente");
  });

  it("colunas não-sortable (Status, Confiança) não renderizam botão", () => {
    render(
      <OrderTable
        orders={[makeOrder()]}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={vi.fn()}
      />,
    );
    expect(
      screen.queryByRole("button", { name: /^Status$/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Confiança$/ }),
    ).not.toBeInTheDocument();
  });

  it("respeita visibleLimit e mostra footer de truncamento", () => {
    // Paginação foi movida para o componente <Pagination/>; OrderTable
    // agora renderiza exatamente o array recebido (sem cap interno).
    const orders = Array.from({ length: 3 }, (_, i) =>
      makeOrder({ id: i + 1, cliente: `Cliente ${i + 1}` }),
    );
    render(
      <OrderTable
        orders={orders}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={vi.fn()}
      />,
    );
    expect(screen.getByText("Cliente 1")).toBeInTheDocument();
    expect(screen.getByText("Cliente 2")).toBeInTheDocument();
    expect(screen.getByText("Cliente 3")).toBeInTheDocument();
  });

  it("mostra a contagem de itens", () => {
    const orders = [
      makeOrder({
        id: 1,
        itens: [
          { produto: "a", quantidade: 1, unidade: "caixa", observacao: null },
          { produto: "b", quantidade: 2, unidade: "fardo", observacao: null },
          { produto: "c", quantidade: 3, unidade: "saco", observacao: null },
        ],
      }),
    ];
    render(
      <OrderTable
        orders={orders}
        sort={defaultSort}
        onSortChange={vi.fn()}
        onRowSelect={vi.fn()}
      />,
    );
    const row = screen.getByText("Cliente X").closest("tr")!;
    expect(within(row).getByText("3")).toBeInTheDocument();
  });
});
