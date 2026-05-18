import { describe, expect, it, vi } from "vitest";

import { createOrderService } from "../services/order-service.js";
import { OrderNotFound, LLMRefusalError } from "../domain/errors.js";
import type { ExtractedOrder, Order } from "../domain/order.js";
import type { LLMExtractor } from "../services/llm-extractor.js";
import type { OrderRepository } from "../repositories/order-repository.js";

const CLEAN_EXTRACTED: ExtractedOrder = {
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
};

const AMBIGUOUS_EXTRACTED: ExtractedOrder = {
  cliente: null,
  itens: [
    {
      produto: "água",
      quantidade: 5,
      unidade: "fardo",
      observacao: "volume não especificado",
    },
  ],
  data_entrega: null,
  data_entrega_raw: "amanhã",
  confidence: "media",
  warnings: ["cliente não informado"],
};

function makeOrderFromExtracted(
  id: number,
  extracted: ExtractedOrder,
  status: Order["status"] = "estruturado",
): Order {
  return {
    id,
    ...extracted,
    status,
    createdAt: "2026-05-15T10:00:00Z",
    clarification_questions: [],
  };
}

function makeExtractor(
  extract: (text: string) => Promise<ExtractedOrder> = vi
    .fn()
    .mockResolvedValue(CLEAN_EXTRACTED),
): LLMExtractor {
  const fn = extract as LLMExtractor;
  (fn as unknown as { refineExtraction: unknown }).refineExtraction = vi.fn();
  return fn;
}

function makeRepo(overrides: Partial<OrderRepository> = {}): OrderRepository {
  const repo: OrderRepository = {
    insert: vi.fn(),
    list: vi.fn(),
    stats: vi.fn(),
    analytics: vi.fn(),
    getById: vi.fn(),
    getClarificationRound: vi.fn(),
    update: vi.fn(),
    ...overrides,
  };
  return repo;
}

describe("order-service", () => {
  it("orquestra extractor → repository.insert e devolve Order (sem warnings)", async () => {
    const cleanOrder = makeOrderFromExtracted(1, CLEAN_EXTRACTED, "estruturado");
    const extractor = makeExtractor(vi.fn().mockResolvedValue(CLEAN_EXTRACTED));
    const repository = makeRepo({
      insert: vi.fn().mockResolvedValue(cleanOrder),
    });
    const service = createOrderService({ extractor, repository });

    const result = await service.createFromText("10 caixas de leite");
    expect(extractor).toHaveBeenCalledWith("10 caixas de leite");
    expect(repository.insert).toHaveBeenCalledOnce();
    expect(result).toEqual(cleanOrder);

    const insertArg = (repository.insert as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0];
    expect(insertArg.status).toBe("estruturado");
    expect(insertArg.clarificationQuestions).toEqual([]);
  });

  it("gera clarification_questions e status='aguardando_clarificacao' quando há ambiguidades", async () => {
    const ambiguousOrder = makeOrderFromExtracted(
      2,
      AMBIGUOUS_EXTRACTED,
      "aguardando_clarificacao",
    );
    const extractor = makeExtractor(vi.fn().mockResolvedValue(AMBIGUOUS_EXTRACTED));
    const repository = makeRepo({
      insert: vi.fn().mockResolvedValue(ambiguousOrder),
    });
    const service = createOrderService({ extractor, repository });

    await service.createFromText("5 fardos de água para amanhã");

    const insertArg = (repository.insert as ReturnType<typeof vi.fn>).mock
      .calls[0]?.[0];
    expect(insertArg.status).toBe("aguardando_clarificacao");
    expect(insertArg.clarificationQuestions.length).toBeGreaterThan(0);
  });

  it("propaga LLMRefusalError do extractor sem chamar o repository", async () => {
    const extractor = makeExtractor(
      vi.fn().mockRejectedValue(new LLMRefusalError("conteúdo proibido")),
    );
    const repository = makeRepo();
    const service = createOrderService({ extractor, repository });

    await expect(service.createFromText("xxx")).rejects.toBeInstanceOf(
      LLMRefusalError,
    );
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("getById propaga OrderNotFound do repository", async () => {
    const repository = makeRepo({
      getById: vi.fn().mockRejectedValue(new OrderNotFound(99)),
    });
    const service = createOrderService({
      extractor: makeExtractor(),
      repository,
    });
    await expect(service.getById(99)).rejects.toBeInstanceOf(OrderNotFound);
  });

  it("refineOrder chama extractor.refineExtraction e atualiza o pedido", async () => {
    const currentOrder = makeOrderFromExtracted(
      1,
      AMBIGUOUS_EXTRACTED,
      "aguardando_clarificacao",
    );
    const refinedExtracted: ExtractedOrder = {
      ...AMBIGUOUS_EXTRACTED,
      cliente: "Mercado Central",
      warnings: [],
      confidence: "alta",
    };
    const refinedOrder = makeOrderFromExtracted(1, refinedExtracted, "estruturado");

    const refineMock = vi.fn().mockResolvedValue(refinedExtracted);
    const extractor = makeExtractor();
    (extractor as unknown as { refineExtraction: ReturnType<typeof vi.fn> })
      .refineExtraction = refineMock;

    const repository = makeRepo({
      getById: vi.fn().mockResolvedValue(currentOrder),
      getClarificationRound: vi.fn().mockResolvedValue(0),
      update: vi.fn().mockResolvedValue(refinedOrder),
    });
    const service = createOrderService({ extractor, repository });

    const result = await service.refineOrder(1, {
      answers: [{ question_id: "cliente", answer: "Mercado Central" }],
    });

    expect(refineMock).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledOnce();
    expect(result).toEqual(refinedOrder);
  });

  it("refineOrder respeita limite de rodadas (2)", async () => {
    const currentOrder = makeOrderFromExtracted(
      1,
      AMBIGUOUS_EXTRACTED,
      "aguardando_clarificacao",
    );
    const refineMock = vi.fn().mockResolvedValue(AMBIGUOUS_EXTRACTED);
    const extractor = makeExtractor();
    (extractor as unknown as { refineExtraction: ReturnType<typeof vi.fn> })
      .refineExtraction = refineMock;

    const updateMock = vi.fn().mockImplementation((_id, payload) => ({
      ...makeOrderFromExtracted(1, payload.extracted, payload.status),
      clarification_questions: payload.clarificationQuestions,
    }));

    const repository = makeRepo({
      getById: vi.fn().mockResolvedValue(currentOrder),
      // 1 já é a rodada atual → próxima vai ser 2 = limite atingido
      getClarificationRound: vi.fn().mockResolvedValue(1),
      update: updateMock,
    });
    const service = createOrderService({ extractor, repository });

    const result = await service.refineOrder(1, { answers: [] });

    // No limite, não geramos novas perguntas
    expect(result.clarification_questions).toEqual([]);
    // Status final reflete o estado da extração (com warnings ainda → pendente_revisao)
    expect(result.status).toBe("pendente_revisao");
  });

  it("list devolve o que o repository devolve", async () => {
    const order = makeOrderFromExtracted(1, CLEAN_EXTRACTED);
    const paginated = {
      orders: [order],
      total: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    };
    const repository = makeRepo({
      list: vi.fn().mockResolvedValue(paginated),
    });
    const service = createOrderService({
      extractor: makeExtractor(),
      repository,
    });
    expect(await service.list()).toEqual(paginated);
  });
});
