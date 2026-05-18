import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderResponse, OrderStats } from "@order-hub/schemas";
import { ordersApi } from "./orders-api";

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

function mockFetchOnce(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  const fetchMock = vi.fn().mockResolvedValueOnce({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    text: () => Promise.resolve(JSON.stringify(body)),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function firstCall(): [string, RequestInit | undefined] {
  const fetchMock = globalThis.fetch as ReturnType<typeof vi.fn>;
  const call = fetchMock.mock.calls[0];
  if (!call) throw new Error("fetch was not called");
  const [url, init] = call as [string, RequestInit | undefined];
  return [url, init];
}

afterEach(() => {
  vi.unstubAllGlobals();
});

const EMPTY_LIST_RESPONSE = {
  orders: [],
  total: 0,
  page: 1,
  pageSize: 10,
  totalPages: 0,
};

describe("ordersApi.list — URL serialization", () => {
  beforeEach(() => {
    mockFetchOnce(EMPTY_LIST_RESPONSE);
  });

  it("sem query → GET /api/pedidos sem querystring", async () => {
    await ordersApi.list();
    expect(firstCall()[0]).toBe("/api/pedidos");
  });

  it("search vira ?search=", async () => {
    await ordersApi.list({ search: "leite" });
    expect(firstCall()[0]).toBe("/api/pedidos?search=leite");
  });

  it("status array vira CSV (?status=a%2Cb)", async () => {
    await ordersApi.list({
      status: ["estruturado", "aguardando_clarificacao"],
    });
    expect(firstCall()[0]).toContain(
      "status=estruturado%2Caguardando_clarificacao",
    );
  });

  it("confidence array vira CSV", async () => {
    await ordersApi.list({ confidence: ["alta", "media"] });
    expect(firstCall()[0]).toContain("confidence=alta%2Cmedia");
  });

  it("status/confidence vazios não viram param", async () => {
    await ordersApi.list({ status: [], confidence: [] });
    expect(firstCall()[0]).toBe("/api/pedidos");
  });

  it("from/to vão pro querystring", async () => {
    await ordersApi.list({ from: "2026-05-01", to: "2026-05-31" });
    const url = firstCall()[0];
    expect(url).toContain("from=2026-05-01");
    expect(url).toContain("to=2026-05-31");
  });

  it("sortBy + sortDir são serializados", async () => {
    await ordersApi.list({ sortBy: "cliente", sortDir: "asc" });
    const url = firstCall()[0];
    expect(url).toContain("sortBy=cliente");
    expect(url).toContain("sortDir=asc");
  });

  it("page=1 é omitido (default), page>1 vai pro querystring", async () => {
    await ordersApi.list({ page: 1 });
    expect(firstCall()[0]).toBe("/api/pedidos");
  });

  it("page=3 vira ?page=3", async () => {
    await ordersApi.list({ page: 3 });
    expect(firstCall()[0]).toContain("page=3");
  });

  it("combina todos os filtros em ordem estável", async () => {
    await ordersApi.list({
      search: "x",
      status: ["estruturado"],
      confidence: ["alta"],
      from: "2026-05-01",
      to: "2026-05-31",
      sortBy: "id",
      sortDir: "desc",
    });
    expect(firstCall()[0]).toBe(
      "/api/pedidos?search=x&status=estruturado&confidence=alta&from=2026-05-01&to=2026-05-31&sortBy=id&sortDir=desc",
    );
  });
});

describe("ordersApi.list — response validation", () => {
  it("devolve response paginado tipado quando backend responde corretamente", async () => {
    const order = makeOrder({ id: 42 });
    mockFetchOnce({
      orders: [order],
      total: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    });
    const data = await ordersApi.list();
    expect(data.orders).toHaveLength(1);
    expect(data.orders[0]?.id).toBe(42);
    expect(data.total).toBe(1);
    expect(data.totalPages).toBe(1);
  });

  it("lança ApiError(response_validation) quando schema não casa", async () => {
    mockFetchOnce([{ id: "not-a-number" }]);
    await expect(ordersApi.list()).rejects.toThrow(/schema esperado/i);
  });
});

const EMPTY_DELTAS = {
  total: 0,
  awaiting: 0,
  structured: 0,
  pendingReview: 0,
  averageConfidence: null,
};

describe("ordersApi.stats", () => {
  it("chama GET /api/pedidos/stats", async () => {
    const stats: OrderStats = {
      total: 3,
      awaiting: 1,
      structured: 1,
      pendingReview: 1,
      averageConfidence: 0.5,
      deltas: EMPTY_DELTAS,
    };
    mockFetchOnce(stats);
    const data = await ordersApi.stats();
    expect(firstCall()[0]).toBe("/api/pedidos/stats");
    expect(data).toEqual(stats);
  });

  it("aceita averageConfidence=null (DB vazio)", async () => {
    mockFetchOnce({
      total: 0,
      awaiting: 0,
      structured: 0,
      pendingReview: 0,
      averageConfidence: null,
      deltas: EMPTY_DELTAS,
    });
    const data = await ordersApi.stats();
    expect(data.averageConfidence).toBeNull();
  });
});

describe("ordersApi — single-order endpoints", () => {
  it("getById chama GET /api/pedido/:id", async () => {
    mockFetchOnce(makeOrder({ id: 7 }));
    const data = await ordersApi.getById(7);
    expect(firstCall()[0]).toBe("/api/pedido/7");
    expect(data.id).toBe(7);
  });

  it("create faz POST com body JSON", async () => {
    mockFetchOnce(makeOrder({ id: 10 }));
    await ordersApi.create("10 caixas de leite");
    const [url, init] = firstCall();
    expect(url).toBe("/api/pedido");
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "content-type": "application/json" });
    expect(init?.body).toBe(JSON.stringify({ text: "10 caixas de leite" }));
  });

  it("refine faz PATCH com body de respostas", async () => {
    mockFetchOnce(makeOrder({ id: 5, status: "estruturado" }));
    await ordersApi.refine(5, {
      answers: [{ question_id: "q1", answer: "Carlos" }],
    });
    const [url, init] = firstCall();
    expect(url).toBe("/api/pedido/5/refine");
    expect(init?.method).toBe("PATCH");
  });
});

describe("ordersApi — error handling", () => {
  it("converte 404 em ApiError", async () => {
    mockFetchOnce(
      { error: "not_found", reason: "pedido não existe" },
      { ok: false, status: 404 },
    );
    await expect(ordersApi.getById(999)).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  it("usa fallback quando payload de erro não tem code/reason", async () => {
    mockFetchOnce({}, { ok: false, status: 500 });
    await expect(ordersApi.getById(1)).rejects.toMatchObject({
      status: 500,
      code: "unknown_error",
    });
  });
});
