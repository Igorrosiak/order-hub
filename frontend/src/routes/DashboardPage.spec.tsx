import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OrderAnalytics, OrderStats } from "@order-hub/schemas";
import { renderWithProviders } from "@/test/utils";
import { DashboardPage } from "./DashboardPage";

const EMPTY_DELTAS = {
  total: 0,
  awaiting: 0,
  structured: 0,
  pendingReview: 0,
  averageConfidence: null,
};

const EMPTY_STATS: OrderStats = {
  total: 0,
  awaiting: 0,
  structured: 0,
  pendingReview: 0,
  averageConfidence: null,
  deltas: EMPTY_DELTAS,
};

const EMPTY_ANALYTICS: OrderAnalytics = {
  ordersPerDay: [],
  confidenceDistribution: { alta: 0, media: 0, baixa: 0 },
  statusDistribution: {
    estruturado: 0,
    aguardando_clarificacao: 0,
    pendente_revisao: 0,
  },
  topClientes: [],
  topProdutos: [],
  averageItemsPerOrder: null,
  recentOrders: [],
};

interface RouteResponses {
  stats?: OrderStats;
  analytics?: OrderAnalytics;
}

function setupFetch(responses: RouteResponses = {}) {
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
    if (url.startsWith("/api/pedidos/analytics")) {
      return {
        ok: true,
        status: 200,
        text: () =>
          Promise.resolve(
            JSON.stringify(responses.analytics ?? EMPTY_ANALYTICS),
          ),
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

describe("DashboardPage (charts + stats)", () => {
  it("renderiza títulos de todos os charts + atividade recente", async () => {
    setupFetch();
    renderWithProviders(<DashboardPage />, {
      routerProps: { initialEntries: ["/"] },
    });

    await waitFor(() => {
      expect(screen.getByText("Pedidos por dia")).toBeInTheDocument();
    });
    expect(screen.getByText("Confiança da extração")).toBeInTheDocument();
    expect(screen.getByText("Distribuição por status")).toBeInTheDocument();
    expect(screen.getByText("Top clientes")).toBeInTheDocument();
    expect(screen.getByText("Top produtos")).toBeInTheDocument();
    expect(screen.getByText("Atividade recente")).toBeInTheDocument();
  });

  it("mostra empty state nos charts quando analytics vem vazio", async () => {
    setupFetch();
    renderWithProviders(<DashboardPage />, {
      routerProps: { initialEntries: ["/"] },
    });

    await waitFor(() => {
      // 5 charts × "Sem dados ainda." na empty state
      expect(screen.getAllByText("Sem dados ainda.")).toHaveLength(5);
    });
    // RecentActivity tem sua própria empty state
    expect(screen.getByText("Nenhum pedido ainda.")).toBeInTheDocument();
  });

  it("renderiza stats cards no topo", async () => {
    setupFetch({
      stats: {
        total: 10,
        awaiting: 2,
        structured: 7,
        pendingReview: 1,
        averageConfidence: 0.85,
        deltas: EMPTY_DELTAS,
      },
    });
    renderWithProviders(<DashboardPage />, {
      routerProps: { initialEntries: ["/"] },
    });

    await waitFor(() => {
      expect(screen.getByText("10")).toBeInTheDocument();
    });
    expect(screen.getByText("A revisar")).toBeInTheDocument();
  });
});
