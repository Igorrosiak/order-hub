import type {
  OrderAnalytics,
  OrderListQuery,
  OrderListResponse,
  OrderStats,
  RefineOrderRequest,
} from "@order-hub/schemas";
import type { ExtractedOrder, Order } from "../domain/order.js";
import type { OrderRepository } from "../repositories/order-repository.js";
import { generateClarifications } from "./clarification-generator.js";
import type { LLMExtractor } from "./llm-extractor.js";

/**
 * Máximo de rodadas de clarificação antes de forçar o pedido pra um status
 * final (estruturado ou pendente_revisao). Evita loop infinito caso o LLM
 * gere perguntas indefinidamente; após o limite, o pedido entra em revisão
 * humana mesmo que ainda tenha ambiguidades.
 *
 * Rodada 1 = extração inicial. Rodada 2 = primeiro refine. Após isso,
 * `finalStatusAfterLimit` decide entre estruturado e pendente_revisao.
 */
const MAX_CLARIFICATION_ROUNDS = 2;

export type OrderService = ReturnType<typeof createOrderService>;

export function createOrderService(deps: {
  extractor: LLMExtractor;
  repository: OrderRepository;
}) {
  const { extractor, repository } = deps;

  return {
    async createFromText(text: string): Promise<Order> {
      const extracted = await extractor(text);
      const questions = generateClarifications(extracted);
      const status = decideStatus(extracted, questions);

      return repository.insert({
        textOriginal: text,
        extracted,
        clarificationQuestions: questions,
        status,
      });
    },

    async list(filters?: OrderListQuery): Promise<OrderListResponse> {
      return repository.list(filters);
    },

    async stats(): Promise<OrderStats> {
      return repository.stats();
    },

    async analytics(): Promise<OrderAnalytics> {
      return repository.analytics();
    },

    async getById(id: number): Promise<Order> {
      return repository.getById(id);
    },

    /**
     * Refine: aplica respostas do usuário às perguntas anteriores via LLM
     * e atualiza o pedido. Limita a MAX_CLARIFICATION_ROUNDS rodadas para
     * evitar loop de perguntas.
     */
    async refineOrder(
      id: number,
      body: RefineOrderRequest,
    ): Promise<Order> {
      const current = await repository.getById(id);

      const refined = await extractor.refineExtraction({
        previous: toExtracted(current),
        questions: current.clarification_questions,
        answers: body.answers,
      });

      const currentRound = await repository.getClarificationRound(id);
      const newRound = currentRound + 1;
      const reachedLimit = newRound >= MAX_CLARIFICATION_ROUNDS;
      const newQuestions = reachedLimit ? [] : generateClarifications(refined);
      const status = reachedLimit
        ? finalStatusAfterLimit(refined)
        : decideStatus(refined, newQuestions);

      return repository.update(id, {
        extracted: refined,
        clarificationQuestions: newQuestions,
        clarificationRound: newRound,
        status,
      });
    },

  };
}

/**
 * Quando não há perguntas pendentes, decide entre `estruturado` (output
 * limpo do LLM) e `pendente_revisao` (precisa revisão humana porque a
 * extração teve baixa confiança ou warnings).
 */
function structuredOrPending(
  extracted: ExtractedOrder,
): "estruturado" | "pendente_revisao" {
  const isClean =
    extracted.confidence === "alta" && extracted.warnings.length === 0;
  return isClean ? "estruturado" : "pendente_revisao";
}

function decideStatus(
  extracted: ExtractedOrder,
  questions: { length: number },
): "estruturado" | "pendente_revisao" | "aguardando_clarificacao" {
  if (questions.length > 0) return "aguardando_clarificacao";
  return structuredOrPending(extracted);
}

function finalStatusAfterLimit(
  extracted: ExtractedOrder,
): "estruturado" | "pendente_revisao" {
  return structuredOrPending(extracted);
}

/**
 * Extrai a "parte LLM" do Order para mandar de volta pro extractor no refine.
 * (Order = ExtractedOrder + metadata; queremos só a parte que o modelo gerou.)
 *
 * `satisfies ExtractedOrder` garante type-safety se ExtractedOrder ganhar
 * novos campos — o TS quebra aqui em vez de divergência silenciosa.
 */
function toExtracted(order: Order): ExtractedOrder {
  return {
    cliente: order.cliente,
    itens: order.itens,
    data_entrega: order.data_entrega,
    data_entrega_raw: order.data_entrega_raw,
    confidence: order.confidence,
    warnings: order.warnings,
  } satisfies ExtractedOrder;
}

