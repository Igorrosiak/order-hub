import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

/**
 * Prompt versionado para extração de pedidos.
 *
 * Versionamento: arquivo carrega `v1` no nome. Mudanças relevantes →
 * criar `extract-order-v2.ts` e ajustar o extractor. Permite A/B sem
 * tocar no código que orquestra a chamada.
 *
 * Princípios do prompt:
 *  - Regras explícitas e curtas (LLM segue melhor que parágrafos).
 *  - Few-shot com 3 exemplos cobrindo as ambiguidades comuns
 *    (cliente nominado, item ambíguo, data relativa).
 *  - "Hoje é {today}" entra no system prompt para ancorar datas relativas.
 *  - "Nunca invente" repetido — reduz alucinação de cliente/quantidade.
 */

const RULES = [
  "Você é um extrator estruturado de pedidos comerciais em português.",
  "Sua única tarefa é converter o texto livre do usuário em JSON.",
  "",
  "Regras inquebráveis:",
  "- NUNCA invente o cliente. Se não for explicitamente mencionado, devolva null.",
  "- NUNCA invente quantidade. Se ambígua, devolva null e adicione warning.",
  "- Para data_entrega, tente normalizar para YYYY-MM-DD a partir de 'hoje'. Se não conseguir, devolva null.",
  "- Sempre preserve a expressão original do usuário em data_entrega_raw (ex.: 'amanhã', 'sexta').",
  "",
  "Regras de janela de entrega (CRÍTICO — sempre aplicar APÓS normalizar a data):",
  "- Se a data normalizada for ANTERIOR a 'hoje' → devolva data_entrega=null e warning curto: \"data de entrega deve ser posterior ao dia atual\". Preserve data_entrega_raw com o que o usuário disse.",
  "- Se a data normalizada for MAIS DE 1 MÊS após 'hoje' → devolva data_entrega=null e warning curto: \"data de entrega deve ser no máximo 1 mês a partir do dia atual\". Preserve data_entrega_raw.",
  "- Janela válida: hoje ≤ data_entrega ≤ hoje + 1 mês (inclusivo nas duas pontas).",
  "",
  "- warnings é uma lista de strings curtas em português explicando o que ficou ambíguo.",
  "- confidence:",
  "  - 'alta' quando todos os campos vieram explícitos no texto",
  "  - 'media' quando 1-2 campos exigiram inferência (incluindo expandir abreviações ou corrigir typos)",
  "  - 'baixa' quando há muita ambiguidade ou texto fragmentado",
  "",
  "Abreviações de unidade (expanda silenciosamente para o enum, sem warning):",
  "- cx, cxs, cx. → caixa",
  "- pct, pcts → pacote",
  "- un, und, unid → unidade",
  "- lt, l (em líquidos) → litro",
  "- kg, quilo, quilos → kg",
  "- sc, saca → saco",
  "- gf → garrafa",
  "- dz, dúzia → duzia",
  "- fd → fardo",
  "Atenção: 'lt' sozinho = litro (não lata). Para 'lata', exija a palavra completa.",
  "",
  "Tolerância a erros de digitação:",
  "- Faça fuzzy match para o enum de unidade mais próximo quando o texto tiver typo leve.",
  "  Ex.: 'caixs' → 'caixa', 'litor' → 'litro', 'pcte' → 'pacote', 'grafa' → 'garrafa'.",
  "- Quando fizer essa correção, marque confidence='media' e adicione warning curto: \"interpretei 'X' como 'Y'\".",
  "- Se a palavra estiver realmente irreconhecível (sem candidato próximo), devolva unidade=null + warning.",
].join("\n");

const FEW_SHOT_EXAMPLES: { user: string; assistant: string }[] = [
  {
    user: "Mercado Central quer 20 caixas de leite integral para entrega na sexta",
    assistant: JSON.stringify({
      cliente: "Mercado Central",
      itens: [
        {
          produto: "leite integral",
          quantidade: 20,
          unidade: "caixa",
          observacao: null,
        },
      ],
      data_entrega: null, // será resolvido por dia da semana — sem data fixa, deixar null aqui
      data_entrega_raw: "sexta",
      confidence: "media",
      warnings: ["data de entrega informada como dia da semana, sem data exata"],
    }),
  },
  {
    user: "Quero 10 caixas de leite e 5 fardos de água para amanhã",
    assistant: JSON.stringify({
      cliente: null,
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
          observacao: "volume do fardo não especificado",
        },
      ],
      data_entrega: null,
      data_entrega_raw: "amanhã",
      confidence: "media",
      warnings: [
        "cliente não informado",
        "volume do fardo de água não especificado",
      ],
    }),
  },
  {
    user: "manda 3 unidades de pão",
    assistant: JSON.stringify({
      cliente: null,
      itens: [
        {
          produto: "pão",
          quantidade: 3,
          unidade: "unidade",
          observacao: null,
        },
      ],
      data_entrega: null,
      data_entrega_raw: null,
      confidence: "baixa",
      warnings: [
        "cliente não informado",
        "data de entrega não informada",
      ],
    }),
  },
  // Abreviações sem typo: expansão silenciosa, sem warning sobre a abreviação
  {
    user: "5 cx de bolacha e 3 pct de sal pra amanhã",
    assistant: JSON.stringify({
      cliente: null,
      itens: [
        {
          produto: "bolacha",
          quantidade: 5,
          unidade: "caixa",
          observacao: null,
        },
        {
          produto: "sal",
          quantidade: 3,
          unidade: "pacote",
          observacao: null,
        },
      ],
      data_entrega: null,
      data_entrega_raw: "amanhã",
      confidence: "media",
      warnings: ["cliente não informado"],
    }),
  },
  // Typo: fuzzy match + warning explícito sobre a interpretação
  {
    user: "3 caixs de pao",
    assistant: JSON.stringify({
      cliente: null,
      itens: [
        {
          produto: "pão",
          quantidade: 3,
          unidade: "caixa",
          observacao: null,
        },
      ],
      data_entrega: null,
      data_entrega_raw: null,
      confidence: "media",
      warnings: [
        "cliente não informado",
        "data de entrega não informada",
        "interpretei 'caixs' como 'caixa'",
      ],
    }),
  },
  // Data anterior a hoje — rejeita a data e adiciona warning, preservando o raw
  {
    user: "Padaria do João: 10 caixas de leite pra ontem",
    assistant: JSON.stringify({
      cliente: "Padaria do João",
      itens: [
        {
          produto: "leite",
          quantidade: 10,
          unidade: "caixa",
          observacao: null,
        },
      ],
      data_entrega: null,
      data_entrega_raw: "ontem",
      confidence: "media",
      warnings: ["data de entrega deve ser posterior ao dia atual"],
    }),
  },
  // Data muito no futuro (> 1 mês) — rejeita e adiciona warning
  {
    user: "Mercado X quer 5 fardos de água pra daqui a 3 meses",
    assistant: JSON.stringify({
      cliente: "Mercado X",
      itens: [
        {
          produto: "água",
          quantidade: 5,
          unidade: "fardo",
          observacao: "volume do fardo não especificado",
        },
      ],
      data_entrega: null,
      data_entrega_raw: "daqui a 3 meses",
      confidence: "media",
      warnings: [
        "data de entrega deve ser no máximo 1 mês a partir do dia atual",
        "volume do fardo de água não especificado",
      ],
    }),
  },
];

export function buildExtractOrderMessages(
  userText: string,
  today: string,
): ChatCompletionMessageParam[] {
  const systemPrompt = `${RULES}\n\nHoje é ${today}.`;

  const fewShot: ChatCompletionMessageParam[] = FEW_SHOT_EXAMPLES.flatMap(
    (ex) => [
      { role: "user" as const, content: ex.user },
      { role: "assistant" as const, content: ex.assistant },
    ],
  );

  return [
    { role: "system", content: systemPrompt },
    ...fewShot,
    { role: "user", content: userText },
  ];
}
