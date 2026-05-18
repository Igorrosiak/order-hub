import {
  UnidadeSchema,
  type ClarificationQuestion,
  type ExtractedOrder,
  type OrderItem,
} from "@order-hub/schemas";

// Sugestões para a pergunta de unidade — deriva direto do enum para
// não dar drift quando UnidadeSchema crescer. "desconhecida" é técnica
// e não faz sentido sugerir pro usuário.
const UNIDADE_SUGGESTIONS = UnidadeSchema.options.filter(
  (u) => u !== "desconhecida",
);

/**
 * Gera perguntas de disambiguação a partir de uma extração com warnings/baixa confiança.
 *
 * Heurístico (não usa LLM) para:
 *  - Custo zero (evita chamada extra a cada pedido)
 *  - Determinístico e testável
 *  - Cobertura é boa porque os warnings já são gerados pelo LLM com contexto
 *
 * Para campos novos no futuro, basta adicionar uma regra aqui.
 *
 * Decisão de produto: máximo 3 perguntas por rodada — evita parecer interrogatório.
 */

const MAX_QUESTIONS_PER_ROUND = 3;

export function generateClarifications(
  extracted: ExtractedOrder,
): ClarificationQuestion[] {
  const questions: ClarificationQuestion[] = [];

  if (!extracted.cliente) {
    questions.push({
      id: "cliente",
      field: "cliente",
      prompt: "Quem é o cliente deste pedido?",
      suggestions: null,
    });
  }

  if (!extracted.data_entrega) {
    questions.push({
      id: "data_entrega",
      field: "data_entrega",
      prompt: extracted.data_entrega_raw
        ? `Qual a data exata? Você mencionou "${extracted.data_entrega_raw}".`
        : "Qual a data desejada para entrega?",
      suggestions: null,
    });
  }

  extracted.itens.forEach((item, idx) => {
    const fieldsToAsk = inspectItemAmbiguity(item);
    if (fieldsToAsk.quantity) {
      questions.push({
        id: `item_${idx}_quantidade`,
        field: `itens[${idx}].quantidade`,
        prompt: `Qual a quantidade exata de "${item.produto}"?`,
        suggestions: null,
      });
    }
    if (fieldsToAsk.unit) {
      questions.push({
        id: `item_${idx}_unidade`,
        field: `itens[${idx}].unidade`,
        prompt: `Qual a unidade de medida para "${item.produto}"?`,
        suggestions: UNIDADE_SUGGESTIONS,
      });
    }
    if (fieldsToAsk.observation) {
      questions.push({
        id: `item_${idx}_volume`,
        field: `itens[${idx}].observacao`,
        prompt: `${capitalize(item.produto)}: ${item.observacao}. Pode esclarecer?`,
        suggestions: null,
      });
    }
  });

  return questions.slice(0, MAX_QUESTIONS_PER_ROUND);
}

function inspectItemAmbiguity(item: OrderItem): {
  quantity: boolean;
  unit: boolean;
  observation: boolean;
} {
  return {
    quantity: item.quantidade === null,
    unit: item.unidade === null || item.unidade === "desconhecida",
    observation: Boolean(
      item.observacao &&
        /(não especific|ambíguo|incerto|sem informa)/i.test(item.observacao),
    ),
  };
}

function capitalize(s: string): string {
  return s.length === 0 ? s : s[0]!.toUpperCase() + s.slice(1);
}
