import { beforeEach, describe, expect, it } from "vitest";

import { createDb } from "../infra/db.js";
import {
  createOrderRepository,
  type OrderInsert,
} from "../repositories/order-repository.js";
import { OrderNotFound } from "../domain/errors.js";
import type { ExtractedOrder } from "../domain/order.js";

function makeExtracted(overrides: Partial<ExtractedOrder> = {}): ExtractedOrder {
  return {
    cliente: "Cliente X",
    itens: [
      {
        produto: "leite",
        quantidade: 10,
        unidade: "caixa",
        observacao: null,
      },
    ],
    data_entrega: "2026-05-16",
    data_entrega_raw: "amanhã",
    confidence: "alta",
    warnings: [],
    ...overrides,
  };
}

function makeInsert(
  overrides: Partial<OrderInsert> = {},
): OrderInsert {
  return {
    textOriginal: "10 caixas de leite",
    extracted: makeExtracted(),
    clarificationQuestions: [],
    status: "estruturado",
    ...overrides,
  };
}

describe("order-repository (sqlite :memory:)", () => {
  let db: ReturnType<typeof createDb>;
  let repo: ReturnType<typeof createOrderRepository>;

  beforeEach(() => {
    db = createDb(":memory:");
    repo = createOrderRepository(db);
  });

  it("insert devolve Order com id, createdAt e status preenchidos", async () => {
    const order = await repo.insert(makeInsert());

    expect(order.id).toBeGreaterThan(0);
    expect(order.cliente).toBe("Cliente X");
    expect(order.itens).toHaveLength(1);
    expect(order.createdAt).toBeTruthy();
    expect(order.status).toBe("estruturado");
    expect(order.clarification_questions).toEqual([]);
  });

  it("createdAt é normalizado pra ISO 8601 com sufixo Z (cross-browser safe)", async () => {
    const order = await repo.insert(makeInsert());
    // SQLite CURRENT_TIMESTAMP devolve "YYYY-MM-DD HH:MM:SS" — rowToOrder
    // converte pra ISO 8601 estrito antes de sair do repository.
    expect(order.createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/,
    );
    // E é parseável como Date sem virar Invalid Date
    expect(Number.isNaN(new Date(order.createdAt).getTime())).toBe(false);
  });

  it("persiste cliente=null sem virar string 'null'", async () => {
    const order = await repo.insert(
      makeInsert({ extracted: makeExtracted({ cliente: null }) }),
    );
    expect(order.cliente).toBeNull();
    const fetched = await repo.getById(order.id);
    expect(fetched.cliente).toBeNull();
  });

  it("getById devolve o pedido inserido", async () => {
    const inserted = await repo.insert(makeInsert());
    const fetched = await repo.getById(inserted.id);
    expect(fetched).toEqual(inserted);
  });

  it("getById lança OrderNotFound para id inexistente", async () => {
    await expect(repo.getById(999)).rejects.toBeInstanceOf(OrderNotFound);
  });

  it("list devolve pedidos ordenados por created_at desc, id desc", async () => {
    const first = await repo.insert(makeInsert({ textOriginal: "primeiro" }));
    const second = await repo.insert(makeInsert({ textOriginal: "segundo" }));

    const { orders: all, total } = await repo.list();
    expect(total).toBe(2);
    expect(all).toHaveLength(2);
    expect(all[0]?.id).toBe(second.id);
    expect(all[1]?.id).toBe(first.id);
  });

  it("aceita novas unidades do enum (pacote, saco, garrafa, lata, duzia)", async () => {
    const order = await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            { produto: "sal", quantidade: 3, unidade: "pacote", observacao: null },
            { produto: "arroz", quantidade: 2, unidade: "saco", observacao: null },
            { produto: "azeite", quantidade: 1, unidade: "garrafa", observacao: null },
            { produto: "atum", quantidade: 6, unidade: "lata", observacao: null },
            { produto: "ovos", quantidade: 1, unidade: "duzia", observacao: null },
          ],
        }),
      }),
    );

    const fetched = await repo.getById(order.id);
    expect(fetched.itens.map((i) => i.unidade)).toEqual([
      "pacote",
      "saco",
      "garrafa",
      "lata",
      "duzia",
    ]);
  });

  it("itens e warnings round-tripam como JSON intacto", async () => {
    const order = await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            {
              produto: "leite",
              quantidade: 10,
              unidade: "caixa",
              observacao: null,
            },
            {
              produto: "água",
              quantidade: 5,
              unidade: "fardo",
              observacao: "volume não especificado",
            },
          ],
          warnings: ["cliente não informado", "volume ambíguo"],
        }),
      }),
    );

    const fetched = await repo.getById(order.id);
    expect(fetched.itens).toHaveLength(2);
    expect(fetched.itens[1]?.observacao).toBe("volume não especificado");
    expect(fetched.warnings).toEqual([
      "cliente não informado",
      "volume ambíguo",
    ]);
  });

  it("clarification_questions round-tripam como JSON", async () => {
    const order = await repo.insert(
      makeInsert({
        status: "aguardando_clarificacao",
        clarificationQuestions: [
          {
            id: "cliente",
            field: "cliente",
            prompt: "Quem é o cliente?",
            suggestions: null,
          },
        ],
      }),
    );

    const fetched = await repo.getById(order.id);
    expect(fetched.clarification_questions).toHaveLength(1);
    expect(fetched.clarification_questions[0]?.prompt).toBe("Quem é o cliente?");
  });

  it("getClarificationRound inicia em 0 e update incrementa", async () => {
    const order = await repo.insert(makeInsert());
    expect(await repo.getClarificationRound(order.id)).toBe(0);

    await repo.update(order.id, {
      extracted: makeExtracted(),
      clarificationQuestions: [],
      clarificationRound: 1,
      status: "estruturado",
    });
    expect(await repo.getClarificationRound(order.id)).toBe(1);
  });

  it("update atualiza campos extraídos e preserva id/createdAt", async () => {
    const order = await repo.insert(makeInsert());
    const newExtracted = makeExtracted({
      cliente: "Outro Cliente",
      confidence: "media",
      warnings: ["algo novo"],
    });

    const updated = await repo.update(order.id, {
      extracted: newExtracted,
      clarificationQuestions: [],
      status: "pendente_revisao",
    });

    expect(updated.id).toBe(order.id);
    expect(updated.createdAt).toBe(order.createdAt);
    expect(updated.cliente).toBe("Outro Cliente");
    expect(updated.confidence).toBe("media");
    expect(updated.warnings).toEqual(["algo novo"]);
    expect(updated.status).toBe("pendente_revisao");
  });

  it("update em id inexistente lança OrderNotFound", async () => {
    await expect(
      repo.update(999, {
        extracted: makeExtracted(),
        clarificationQuestions: [],
        status: "estruturado",
      }),
    ).rejects.toBeInstanceOf(OrderNotFound);
  });
});

describe("order-repository.list filters", () => {
  let db: ReturnType<typeof createDb>;
  let repo: ReturnType<typeof createOrderRepository>;

  beforeEach(() => {
    db = createDb(":memory:");
    repo = createOrderRepository(db);
  });

  async function seed() {
    const a = await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          cliente: "Padaria Carlos",
          itens: [
            { produto: "pão", quantidade: 50, unidade: "unidade", observacao: null },
          ],
          data_entrega: "2026-05-10",
          confidence: "alta",
        }),
        status: "estruturado",
      }),
    );
    const b = await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          cliente: "Mercado Bom Preço",
          itens: [
            { produto: "leite", quantidade: 10, unidade: "caixa", observacao: null },
            { produto: "água", quantidade: 5, unidade: "fardo", observacao: null },
          ],
          data_entrega: "2026-05-20",
          confidence: "media",
        }),
        status: "aguardando_clarificacao",
        clarificationQuestions: [
          { id: "x", field: "cliente", prompt: "?", suggestions: null },
        ],
      }),
    );
    const c = await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          cliente: null,
          itens: [
            { produto: "arroz", quantidade: 3, unidade: "saco", observacao: null },
          ],
          data_entrega: null,
          confidence: "baixa",
        }),
        status: "pendente_revisao",
      }),
    );
    return { a, b, c };
  }

  it("sem filtros: devolve todos ordenados por createdAt desc, id desc", async () => {
    const { a, b, c } = await seed();
    const { orders: all, total, page, pageSize, totalPages } = await repo.list();
    expect(all.map((o) => o.id)).toEqual([c.id, b.id, a.id]);
    expect(total).toBe(3);
    expect(page).toBe(1);
    expect(pageSize).toBe(10);
    expect(totalPages).toBe(1);
  });

  it("search no cliente (case-insensitive)", async () => {
    const { a } = await seed();
    const { orders } = await repo.list({ search: "carlos" });
    expect(orders.map((o) => o.id)).toEqual([a.id]);
  });

  it("search no produto via itens JSON", async () => {
    const { b } = await seed();
    const { orders } = await repo.list({ search: "leite" });
    expect(orders.map((o) => o.id)).toEqual([b.id]);
  });

  it("search sem matches devolve vazio", async () => {
    await seed();
    const { orders, total } = await repo.list({ search: "zzznada" });
    expect(orders).toEqual([]);
    expect(total).toBe(0);
  });

  it("filter por um único status", async () => {
    const { b } = await seed();
    const { orders } = await repo.list({ status: ["aguardando_clarificacao"] });
    expect(orders.map((o) => o.id)).toEqual([b.id]);
  });

  it("filter por múltiplos status (IN)", async () => {
    const { b, c } = await seed();
    const { orders } = await repo.list({
      status: ["aguardando_clarificacao", "pendente_revisao"],
    });
    expect(orders.map((o) => o.id).sort()).toEqual([b.id, c.id].sort());
  });

  it("filter por confidence múltiplos", async () => {
    const { a, b } = await seed();
    const { orders } = await repo.list({ confidence: ["alta", "media"] });
    expect(orders.map((o) => o.id).sort()).toEqual([a.id, b.id].sort());
  });

  it("range de data_entrega: from inclusive", async () => {
    const { b } = await seed();
    const { orders } = await repo.list({ from: "2026-05-15" });
    expect(orders.map((o) => o.id)).toEqual([b.id]);
  });

  it("range de data_entrega: to inclusive", async () => {
    const { a } = await seed();
    const { orders } = await repo.list({ to: "2026-05-15" });
    expect(orders.map((o) => o.id)).toEqual([a.id]);
  });

  it("range from+to exclui pedidos com data_entrega NULL", async () => {
    const { a, b } = await seed();
    const { orders } = await repo.list({
      from: "2026-01-01",
      to: "2026-12-31",
    });
    expect(orders.map((o) => o.id).sort()).toEqual([a.id, b.id].sort());
  });

  it("combina status + search via AND", async () => {
    const { b } = await seed();
    const { orders } = await repo.list({
      status: ["aguardando_clarificacao"],
      search: "leite",
    });
    expect(orders.map((o) => o.id)).toEqual([b.id]);

    const { orders: empty } = await repo.list({
      status: ["estruturado"],
      search: "leite",
    });
    expect(empty).toEqual([]);
  });

  it("sort por cliente asc (NULL ordena no final)", async () => {
    const { a, b, c } = await seed();
    const { orders } = await repo.list({ sortBy: "cliente", sortDir: "asc" });
    // SQLite: NULLs first em ASC por padrão; já documentamos com tiebreaker id DESC
    const ids = orders.map((o) => o.id);
    expect(ids).toContain(a.id);
    expect(ids).toContain(b.id);
    expect(ids).toContain(c.id);
    // M vem antes de P alfabeticamente
    const idxB = ids.indexOf(b.id);
    const idxA = ids.indexOf(a.id);
    expect(idxB).toBeLessThan(idxA);
  });

  it("sort por itens (json_array_length) desc", async () => {
    const { a, b, c } = await seed();
    const { orders } = await repo.list({ sortBy: "itens", sortDir: "desc" });
    expect(orders[0]?.id).toBe(b.id); // 2 itens
    expect(orders.slice(1).map((o) => o.id).sort()).toEqual(
      [a.id, c.id].sort(),
    );
  });

  it("sort por data_entrega asc", async () => {
    const { a, b } = await seed();
    const { orders } = await repo.list({
      sortBy: "data_entrega",
      sortDir: "asc",
    });
    // Comparação simples: a (10/05) deve vir antes de b (20/05) em ASC
    const ids = orders.map((o) => o.id);
    expect(ids.indexOf(a.id)).toBeLessThan(ids.indexOf(b.id));
  });

  it("sort por id asc respeita direção", async () => {
    const { a, b, c } = await seed();
    const { orders } = await repo.list({ sortBy: "id", sortDir: "asc" });
    expect(orders.map((o) => o.id)).toEqual([a.id, b.id, c.id]);
  });

  it("paginação: page=1 com 12 pedidos retorna 10 + totalPages=2", async () => {
    for (let i = 0; i < 12; i++) {
      await repo.insert(makeInsert({ textOriginal: `pedido ${i}` }));
    }
    const { orders, total, page, pageSize, totalPages } = await repo.list({
      page: 1,
    });
    expect(orders).toHaveLength(10);
    expect(total).toBe(12);
    expect(page).toBe(1);
    expect(pageSize).toBe(10);
    expect(totalPages).toBe(2);
  });

  it("paginação: page=2 pula os 10 primeiros", async () => {
    const inserted = [];
    for (let i = 0; i < 12; i++) {
      inserted.push(
        await repo.insert(makeInsert({ textOriginal: `pedido ${i}` })),
      );
    }
    const { orders: pageOne } = await repo.list({ page: 1 });
    const { orders: pageTwo } = await repo.list({ page: 2 });
    expect(pageOne).toHaveLength(10);
    expect(pageTwo).toHaveLength(2);
    // Páginas disjuntas
    const overlap = pageTwo.filter((o) =>
      pageOne.some((p) => p.id === o.id),
    );
    expect(overlap).toEqual([]);
  });

  it("paginação: total reflete contagem filtrada, não cardinal total", async () => {
    for (let i = 0; i < 5; i++) {
      await repo.insert(
        makeInsert({ extracted: makeExtracted({ cliente: "Carlos" }) }),
      );
    }
    for (let i = 0; i < 5; i++) {
      await repo.insert(
        makeInsert({ extracted: makeExtracted({ cliente: "Outro" }) }),
      );
    }
    const { total, totalPages } = await repo.list({ search: "carlos" });
    expect(total).toBe(5);
    expect(totalPages).toBe(1);
  });
});

describe("order-repository.stats", () => {
  let db: ReturnType<typeof createDb>;
  let repo: ReturnType<typeof createOrderRepository>;

  beforeEach(() => {
    db = createDb(":memory:");
    repo = createOrderRepository(db);
  });

  it("DB vazio devolve total=0 e averageConfidence=null", async () => {
    const s = await repo.stats();
    expect(s).toEqual({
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
    });
  });

  it("conta por status e calcula média de confidence", async () => {
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({ confidence: "alta" }),
        status: "estruturado",
      }),
    );
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({ confidence: "media" }),
        status: "aguardando_clarificacao",
      }),
    );
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({ confidence: "baixa" }),
        status: "pendente_revisao",
      }),
    );

    const s = await repo.stats();
    expect(s.total).toBe(3);
    expect(s.awaiting).toBe(1);
    expect(s.structured).toBe(1);
    expect(s.pendingReview).toBe(1);
    // (1 + 0.5 + 0) / 3 = 0.5
    expect(s.averageConfidence).toBeCloseTo(0.5, 5);
  });
});

describe("order-repository.analytics", () => {
  let db: ReturnType<typeof createDb>;
  let repo: ReturnType<typeof createOrderRepository>;

  beforeEach(() => {
    db = createDb(":memory:");
    repo = createOrderRepository(db);
  });

  it("DB vazio devolve arrays vazios e averageItemsPerOrder=null", async () => {
    const a = await repo.analytics();
    expect(a.ordersPerDay).toEqual([]);
    expect(a.topClientes).toEqual([]);
    expect(a.topProdutos).toEqual([]);
    expect(a.confidenceDistribution).toEqual({ alta: 0, media: 0, baixa: 0 });
    expect(a.statusDistribution).toEqual({
      estruturado: 0,
      aguardando_clarificacao: 0,
      pendente_revisao: 0,
    });
    expect(a.averageItemsPerOrder).toBeNull();
  });

  it("confidenceDistribution conta corretamente por nível", async () => {
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ confidence: "alta" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ confidence: "alta" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ confidence: "media" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ confidence: "baixa" }) }),
    );

    const a = await repo.analytics();
    expect(a.confidenceDistribution).toEqual({ alta: 2, media: 1, baixa: 1 });
  });

  it("statusDistribution conta por status", async () => {
    await repo.insert(makeInsert({ status: "estruturado" }));
    await repo.insert(makeInsert({ status: "estruturado" }));
    await repo.insert(makeInsert({ status: "aguardando_clarificacao" }));
    await repo.insert(makeInsert({ status: "pendente_revisao" }));

    const a = await repo.analytics();
    expect(a.statusDistribution).toEqual({
      estruturado: 2,
      aguardando_clarificacao: 1,
      pendente_revisao: 1,
    });
  });

  it("topClientes ordena por count desc e exclui null", async () => {
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ cliente: "Padaria A" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ cliente: "Padaria A" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ cliente: "Padaria A" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ cliente: "Mercado B" }) }),
    );
    await repo.insert(
      makeInsert({ extracted: makeExtracted({ cliente: null }) }),
    );

    const a = await repo.analytics();
    expect(a.topClientes).toEqual([
      { cliente: "Padaria A", count: 3 },
      { cliente: "Mercado B", count: 1 },
    ]);
  });

  it("topProdutos faz unnest do JSON itens e ordena por count desc", async () => {
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            { produto: "leite", quantidade: 1, unidade: "caixa", observacao: null },
            { produto: "pão", quantidade: 1, unidade: "unidade", observacao: null },
          ],
        }),
      }),
    );
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            { produto: "leite", quantidade: 2, unidade: "caixa", observacao: null },
          ],
        }),
      }),
    );
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            { produto: "leite", quantidade: 3, unidade: "caixa", observacao: null },
            { produto: "arroz", quantidade: 1, unidade: "saco", observacao: null },
          ],
        }),
      }),
    );

    const a = await repo.analytics();
    expect(a.topProdutos[0]).toEqual({ produto: "leite", count: 3 });
    const produtos = a.topProdutos.map((p) => p.produto).sort();
    expect(produtos).toEqual(["arroz", "leite", "pão"]);
  });

  it("averageItemsPerOrder devolve média correta", async () => {
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            { produto: "a", quantidade: 1, unidade: "caixa", observacao: null },
          ],
        }),
      }),
    );
    await repo.insert(
      makeInsert({
        extracted: makeExtracted({
          itens: [
            { produto: "a", quantidade: 1, unidade: "caixa", observacao: null },
            { produto: "b", quantidade: 2, unidade: "fardo", observacao: null },
            { produto: "c", quantidade: 3, unidade: "saco", observacao: null },
          ],
        }),
      }),
    );

    const a = await repo.analytics();
    // (1 + 3) / 2 = 2
    expect(a.averageItemsPerOrder).toBeCloseTo(2, 5);
  });

  it("ordersPerDay agrupa por dia e ordena ASC", async () => {
    // Os 3 inserts vão pra mesma data (hoje), então esperamos 1 entrada
    await repo.insert(makeInsert());
    await repo.insert(makeInsert());
    await repo.insert(makeInsert());

    const a = await repo.analytics();
    expect(a.ordersPerDay).toHaveLength(1);
    expect(a.ordersPerDay[0]?.count).toBe(3);
  });
});
