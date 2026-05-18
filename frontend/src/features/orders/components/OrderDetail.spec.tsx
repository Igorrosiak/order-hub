import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OrderResponse } from "@order-hub/schemas";
import { renderWithProviders } from "@/test/utils";
import { OrderDetail } from "./OrderDetail";

function makeOrder(overrides: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 1,
    cliente: "Padaria Carlos",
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

function mockFetchOrder(order: OrderResponse) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(order)),
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("OrderDetail", () => {
  it("mostra skeletons enquanto carrega", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockReturnValue(new Promise(() => {})),
    );
    const { container } = renderWithProviders(<OrderDetail id={1} />);
    // skeletons usam animate-pulse — checagem estrutural
    const skeletons = container.querySelectorAll(".animate-pulse");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renderiza header com id e dados do pedido", async () => {
    mockFetchOrder(makeOrder({ id: 42 }));
    renderWithProviders(<OrderDetail id={42} />);

    await waitFor(() => {
      expect(screen.getByText(/Pedido #42/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Padaria Carlos")).toBeInTheDocument();
    expect(screen.getByText("20/05/2026")).toBeInTheDocument();
  });

  it("pluraliza a unidade no resumo do item quando quantidade > 1", async () => {
    mockFetchOrder(
      makeOrder({
        itens: [
          { produto: "leite", quantidade: 3, unidade: "caixa", observacao: null },
        ],
      }),
    );
    renderWithProviders(<OrderDetail id={1} />);
    await waitFor(() => {
      expect(screen.getByText("3 caixas")).toBeInTheDocument();
    });
  });

  it("mostra cliente 'não informado' em itálico quando null", async () => {
    mockFetchOrder(makeOrder({ cliente: null }));
    renderWithProviders(<OrderDetail id={1} />);
    await waitFor(() => {
      expect(screen.getByText("não informado")).toBeInTheDocument();
    });
  });

  it("renderiza ClarificationPanel quando status=aguardando_clarificacao", async () => {
    mockFetchOrder(
      makeOrder({
        status: "aguardando_clarificacao",
        clarification_questions: [
          {
            id: "cliente",
            field: "cliente",
            prompt: "Qual o nome do cliente?",
            suggestions: null,
          },
        ],
      }),
    );
    renderWithProviders(<OrderDetail id={1} />);
    await waitFor(() => {
      expect(
        screen.getByText("Qual o nome do cliente?"),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: /Refinar pedido/i }),
    ).toBeInTheDocument();
  });

  it("mostra erro humanizado quando fetch falha com 404", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        text: () =>
          Promise.resolve(
            JSON.stringify({ error: "not_found", reason: "não existe" }),
          ),
      }),
    );
    renderWithProviders(<OrderDetail id={999} />);
    await waitFor(() => {
      expect(screen.getByText("Pedido não encontrado.")).toBeInTheDocument();
    });
  });
});
