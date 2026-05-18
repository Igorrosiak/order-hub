import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OrderResponse, OrderStats } from "@order-hub/schemas";
import { renderWithProviders } from "@/test/utils";
import { OrdersPage } from "./OrdersPage";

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

const EMPTY_STATS: OrderStats = {
  total: 0,
  awaiting: 0,
  structured: 0,
  pendingReview: 0,
  averageConfidence: null,
  deltas: {
    total: 0,
    awaiting: 0,
    structured: 0,
    pendingReview: 0,
    averageConfidence: null,
  },
};

interface RouteResponses {
  list?: OrderResponse[];
  stats?: OrderStats;
}

function paginated(orders: OrderResponse[]) {
  return {
    orders,
    total: orders.length,
    page: 1,
    pageSize: 10,
    totalPages: orders.length === 0 ? 0 : Math.ceil(orders.length / 10),
  };
}

function setupFetch(
  responses: RouteResponses,
  onListCall?: (url: string) => void,
) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : String(input);
    if (url.startsWith("/api/pedidos/stats")) {
      return {
        ok: true,
        status: 200,
        text: () =>
          Promise.resolve(JSON.stringify(responses.stats ?? EMPTY_STATS)),
      };
    }
    if (url.startsWith("/api/pedidos")) {
      onListCall?.(url);
      return {
        ok: true,
        status: 200,
        text: () =>
          Promise.resolve(JSON.stringify(paginated(responses.list ?? []))),
      };
    }
    throw new Error(`unexpected fetch to ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("OrdersPage (integration)", () => {
  it("DB vazio sem filtros → renderiza EmptyOrders", async () => {
    setupFetch({ list: [] });
    renderWithProviders(<OrdersPage />, {
      routerProps: { initialEntries: ["/orders"] },
    });

    await waitFor(() => {
      expect(screen.getByText("Nenhum pedido ainda")).toBeInTheDocument();
    });
  });

  it("com pedidos renderiza tabela e botão 'Novo pedido' como trigger do modal", async () => {
    setupFetch({
      list: [
        makeOrder({ id: 1, cliente: "Padaria Carlos" }),
        makeOrder({
          id: 2,
          cliente: "Mercado Bom Preço",
          status: "aguardando_clarificacao",
        }),
      ],
    });
    renderWithProviders(<OrdersPage />, {
      routerProps: { initialEntries: ["/orders"] },
    });

    await waitFor(() => {
      expect(screen.getByText("Padaria Carlos")).toBeInTheDocument();
    });
    expect(screen.getByText("Mercado Bom Preço")).toBeInTheDocument();
    // O botão "Novo pedido" agora é trigger de Dialog, não link
    const cta = screen.getByRole("button", { name: /Novo pedido/i });
    expect(cta).toBeInTheDocument();
    expect(cta).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("monta querystring com filtros da URL", async () => {
    const calls: string[] = [];
    setupFetch({ list: [] }, (url) => calls.push(url));
    renderWithProviders(<OrdersPage />, {
      routerProps: {
        initialEntries: [
          "/orders?search=carlos&status=estruturado&sortBy=cliente&sortDir=asc",
        ],
      },
    });

    await waitFor(() => {
      const listCall = calls.find((u) => !u.includes("/stats"));
      expect(listCall).toBeDefined();
      expect(listCall).toContain("search=carlos");
      expect(listCall).toContain("status=estruturado");
      expect(listCall).toContain("sortBy=cliente");
      expect(listCall).toContain("sortDir=asc");
    });
  });

  it("backend resposta vazia + filtros ativos → NoResults com clear", async () => {
    setupFetch({ list: [] });
    renderWithProviders(<OrdersPage />, {
      routerProps: { initialEntries: ["/orders?search=zzz"] },
    });

    await waitFor(() => {
      expect(screen.getByText("Nenhum pedido encontrado")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: /Limpar filtros/i }),
    ).toBeInTheDocument();
  });

  it("click no header sortable refaz request com novo sort", async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    setupFetch({ list: [makeOrder()] }, (url) => calls.push(url));
    renderWithProviders(<OrdersPage />, {
      routerProps: { initialEntries: ["/orders"] },
    });

    await waitFor(() => {
      expect(screen.getByText("Padaria Carlos")).toBeInTheDocument();
    });
    const initialCount = calls.length;
    await user.click(screen.getByRole("button", { name: /Cliente/i }));
    await waitFor(() => {
      expect(calls.length).toBeGreaterThan(initialCount);
    });
    const lastCall = calls[calls.length - 1]!;
    expect(lastCall).toContain("sortBy=cliente");
  });
});
