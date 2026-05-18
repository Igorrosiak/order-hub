import { z } from "zod";

/**
 * SCHEMAS CANÔNICOS — fonte da verdade compartilhada entre backend e frontend.
 *
 * Convenções para structured outputs do OpenAI:
 *  - Campos opcionais usam .nullable(), NUNCA .optional() (a API rejeita).
 *  - additionalProperties: false é forçado pelo helper zodResponseFormat.
 *  - Mantenha enums fechados (z.enum) — strings livres confundem o modelo.
 */

export const UnidadeSchema = z.enum([
  "caixa",
  "fardo",
  "pacote",
  "saco",
  "garrafa",
  "lata",
  "duzia",
  "unidade",
  "litro",
  "kg",
  "desconhecida",
]);

export const OrderItemSchema = z.object({
  produto: z.string().min(1),
  quantidade: z.number().int().positive().nullable(),
  unidade: UnidadeSchema.nullable(),
  observacao: z.string().nullable(),
});

export const ConfidenceSchema = z.enum(["alta", "media", "baixa"]);

export const OrderStatusSchema = z.enum([
  "pendente_revisao",
  "estruturado",
  "aguardando_clarificacao",
]);

/**
 * Saída do LLM. É o que `zodResponseFormat` passa para a OpenAI converter em JSON Schema.
 */
export const ExtractedOrderSchema = z.object({
  cliente: z.string().nullable(),
  itens: z.array(OrderItemSchema).min(1),
  data_entrega: z.string().nullable(), // ISO YYYY-MM-DD
  data_entrega_raw: z.string().nullable(), // expressão original do usuário
  confidence: ConfidenceSchema,
  warnings: z.array(z.string()),
});

/**
 * Body do POST /pedido. Validado por fastify-type-provider-zod.
 */
export const CreateOrderRequestSchema = z.object({
  text: z.string().min(3).max(2000),
});

/**
 * Pergunta dinâmica gerada quando confidence < alta ou há warnings.
 * Renderizada no front; usuário responde via PATCH /pedido/:id/refine.
 */
export const ClarificationQuestionSchema = z.object({
  id: z.string(),
  field: z.string(),
  prompt: z.string(),
  suggestions: z.array(z.string()).nullable(),
});

/**
 * Body do PATCH /pedido/:id/refine — respostas para as perguntas geradas.
 */
export const RefineOrderRequestSchema = z.object({
  answers: z.array(
    z.object({
      question_id: z.string(),
      answer: z.string(),
    }),
  ),
});

/**
 * Resposta dos endpoints GET. Estende ExtractedOrder com colunas do DB
 * + lista de perguntas pendentes para o front exibir.
 */
export const OrderResponseSchema = ExtractedOrderSchema.extend({
  id: z.number().int().positive(),
  status: OrderStatusSchema,
  /**
   * Timestamp absoluto em UTC no formato ISO 8601 com sufixo Z
   * (e.g., "2026-05-18T14:32:00Z"). Frontend converte pra TZ local
   * só na exibição (formatDateTime / formatDistanceToNow).
   */
  createdAt: z.string().datetime(),
  clarification_questions: z.array(ClarificationQuestionSchema),
});

/**
 * Helper: aceita string CSV ("a,b,c") e devolve array tipado validado.
 * Usado nos query params do GET /pedidos para permitir múltiplos valores
 * em status/confidence sem precisar de array-style querystring.
 */
const csvOf = <T extends z.ZodTypeAny>(schema: T) =>
  z
    .string()
    .transform((s) => s.split(",").map((p) => p.trim()).filter(Boolean))
    .pipe(z.array(schema));

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const OrderSortKeySchema = z.enum([
  "id",
  "cliente",
  "itens",
  "data_entrega",
  "createdAt",
]);

export const OrderSortDirSchema = z.enum(["asc", "desc"]);

/**
 * Query params do GET /pedidos.
 * Arrays em CSV (status, confidence) → coerente com o que o frontend
 * já grava na URL via useSearchParams.
 */
export const OrderListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  status: csvOf(OrderStatusSchema).optional(),
  confidence: csvOf(ConfidenceSchema).optional(),
  /** YYYY-MM-DD — data calendário inicial (inclusive), timezone-naive. */
  from: IsoDateSchema.optional(),
  /** YYYY-MM-DD — data calendário final (inclusive), timezone-naive. */
  to: IsoDateSchema.optional(),
  sortBy: OrderSortKeySchema.optional(),
  sortDir: OrderSortDirSchema.optional(),
  /** Página 1-indexed. Default = 1. */
  page: z.coerce.number().int().positive().optional(),
});

/** Tamanho fixo de página. Não é exposto como query param — boa prática REST. */
export const PAGE_SIZE = 10;

/**
 * Resposta paginada do GET /pedidos.
 * `total` é a contagem total filtrada (não cap em pageSize), pra calcular totalPages no front.
 */
export const OrderListResponseSchema = z.object({
  orders: z.array(OrderResponseSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  totalPages: z.number().int().nonnegative(),
});

/**
 * Resposta do GET /pedidos/stats — agregação calculada via SQL,
 * sem trazer linhas. averageConfidence é 0..1 (alta=1, media=0.5, baixa=0),
 * ou null quando total=0.
 */
/**
 * Diferenças vs período anterior (últimos 30d - 30d-60d anteriores).
 * - Para counts: número absoluto (X criados a mais/menos)
 * - Para averageConfidence: diferença em pontos (0..1), null se sem dados
 *   no período anterior pra comparar
 */
export const OrderStatsDeltasSchema = z.object({
  total: z.number().int().nullable(),
  awaiting: z.number().int().nullable(),
  structured: z.number().int().nullable(),
  pendingReview: z.number().int().nullable(),
  averageConfidence: z.number().nullable(),
});

export const OrderStatsSchema = z.object({
  total: z.number().int().nonnegative(),
  awaiting: z.number().int().nonnegative(),
  structured: z.number().int().nonnegative(),
  pendingReview: z.number().int().nonnegative(),
  averageConfidence: z.number().nullable(),
  deltas: OrderStatsDeltasSchema,
});

/**
 * Resposta do GET /pedidos/analytics — agregações para os gráficos
 * do dashboard. Todas calculadas em SQL.
 */
export const OrderAnalyticsSchema = z.object({
  ordersPerDay: z.array(
    z.object({
      date: z.string(), // YYYY-MM-DD
      count: z.number().int().nonnegative(),
    }),
  ),
  confidenceDistribution: z.object({
    alta: z.number().int().nonnegative(),
    media: z.number().int().nonnegative(),
    baixa: z.number().int().nonnegative(),
  }),
  statusDistribution: z.object({
    estruturado: z.number().int().nonnegative(),
    aguardando_clarificacao: z.number().int().nonnegative(),
    pendente_revisao: z.number().int().nonnegative(),
  }),
  topClientes: z.array(
    z.object({
      cliente: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  topProdutos: z.array(
    z.object({
      produto: z.string(),
      count: z.number().int().nonnegative(),
    }),
  ),
  averageItemsPerOrder: z.number().nullable(),
  recentOrders: z.array(OrderResponseSchema).max(10),
});

export type Unidade = z.infer<typeof UnidadeSchema>;
export type Confidence = z.infer<typeof ConfidenceSchema>;
export type OrderStatus = z.infer<typeof OrderStatusSchema>;
export type OrderItem = z.infer<typeof OrderItemSchema>;
export type ExtractedOrder = z.infer<typeof ExtractedOrderSchema>;
export type CreateOrderRequest = z.infer<typeof CreateOrderRequestSchema>;
export type ClarificationQuestion = z.infer<typeof ClarificationQuestionSchema>;
export type RefineOrderRequest = z.infer<typeof RefineOrderRequestSchema>;
export type OrderResponse = z.infer<typeof OrderResponseSchema>;
export type OrderSortKey = z.infer<typeof OrderSortKeySchema>;
export type OrderSortDir = z.infer<typeof OrderSortDirSchema>;
export type OrderListQuery = z.infer<typeof OrderListQuerySchema>;
export type OrderListResponse = z.infer<typeof OrderListResponseSchema>;
export type OrderStats = z.infer<typeof OrderStatsSchema>;
export type OrderStatsDeltas = z.infer<typeof OrderStatsDeltasSchema>;
export type OrderAnalytics = z.infer<typeof OrderAnalyticsSchema>;
