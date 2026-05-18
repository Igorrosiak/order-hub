import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import type {
  ClarificationQuestion,
  ExtractedOrder,
  RefineOrderRequest,
} from "@order-hub/schemas";

/**
 * Prompt para o refinamento conversacional.
 *
 * Recebe: pedido atual + perguntas que foram feitas + respostas do usuário.
 * Devolve: novo ExtractedOrder com os campos atualizados.
 *
 * Regras-chave:
 *  - Manter campos que NÃO foram perguntados intactos.
 *  - Se a resposta do usuário não esclarece, manter o campo como null + warning.
 *  - Reduzir warnings que foram resolvidos pelas respostas.
 */

const RULES = [
  "Você está REFINANDO um pedido que foi extraído antes mas tinha campos ambíguos.",
  "Você recebe: (1) o pedido atual, (2) as perguntas que foram feitas, (3) as respostas do usuário.",
  "Sua tarefa é devolver o pedido ATUALIZADO com as respostas aplicadas.",
  "",
  "Regras:",
  "- Mantenha campos que NÃO foram perguntados exatamente como estavam.",
  "- Aplique as respostas aos campos correspondentes com cuidado para não inventar dados.",
  "- Se uma resposta não esclarecer (ex.: 'sei lá', vazio), mantenha o campo como null e mantenha o warning.",
  "- Remova warnings que foram resolvidos pelas respostas. Mantenha warnings que continuam válidos.",
  "- confidence: pode subir se a maioria dos campos ficou explícita após as respostas.",
  "- NUNCA invente dados. Se a resposta é confusa, mantenha null + warning.",
  "",
  "Regras de janela de entrega (aplicar SEMPRE que data_entrega for atualizada):",
  "- Janela válida: hoje ≤ data_entrega ≤ hoje + 1 mês (inclusivo nas duas pontas).",
  "- Se a resposta apontar para data ANTERIOR a 'hoje' → mantenha data_entrega=null e warning: \"data de entrega deve ser posterior ao dia atual\". Atualize data_entrega_raw com o texto da resposta.",
  "- Se a resposta apontar para data MAIS DE 1 MÊS após 'hoje' → mantenha data_entrega=null e warning: \"data de entrega deve ser no máximo 1 mês a partir do dia atual\". Atualize data_entrega_raw.",
  "- Só preencha data_entrega quando a resposta cair dentro da janela válida.",
].join("\n");

interface BuildRefinePromptInput {
  previous: ExtractedOrder;
  questions: ClarificationQuestion[];
  answers: RefineOrderRequest["answers"];
  today: string;
}

export function buildRefineOrderMessages({
  previous,
  questions,
  answers,
  today,
}: BuildRefinePromptInput): ChatCompletionMessageParam[] {
  const systemPrompt = `${RULES}\n\nHoje é ${today}.`;

  const qaPairs = questions.map((q) => {
    const found = answers.find((a) => a.question_id === q.id);
    return {
      pergunta: q.prompt,
      campo: q.field,
      resposta: found?.answer ?? "(sem resposta)",
    };
  });

  const userPayload = {
    pedido_atual: previous,
    perguntas_e_respostas: qaPairs,
  };

  return [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: `Refine este pedido com base nas respostas:\n\n${JSON.stringify(
        userPayload,
        null,
        2,
      )}`,
    },
  ];
}
