import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  like,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type {
  ClarificationQuestion,
  OrderAnalytics,
  OrderListQuery,
  OrderListResponse,
  OrderStats,
} from "@order-hub/schemas";
import { PAGE_SIZE } from "@order-hub/schemas";
import { OrderNotFound } from "../domain/errors.js";
import type { ExtractedOrder, Order } from "../domain/order.js";
import type { Db } from "../infra/db.js";
import { orders, type OrderRow } from "../infra/schema.js";

export type OrderRepository = ReturnType<typeof createOrderRepository>;

export interface OrderUpdate {
  extracted: ExtractedOrder;
  clarificationQuestions: ClarificationQuestion[];
  status: "estruturado" | "pendente_revisao" | "aguardando_clarificacao";
  clarificationRound?: number;
}

export interface OrderInsert {
  textOriginal: string;
  extracted: ExtractedOrder;
  clarificationQuestions: ClarificationQuestion[];
  status: "estruturado" | "pendente_revisao" | "aguardando_clarificacao";
}

export function createOrderRepository(db: Db) {
  return {
    async insert(input: OrderInsert): Promise<Order> {
      const { textOriginal, extracted, clarificationQuestions, status } = input;

      const [row] = db
        .insert(orders)
        .values({
          textOriginal,
          cliente: extracted.cliente,
          itens: extracted.itens,
          dataEntrega: extracted.data_entrega,
          dataEntregaRaw: extracted.data_entrega_raw,
          confidence: extracted.confidence,
          warnings: extracted.warnings,
          clarificationQuestions,
          clarificationRound: 0,
          status,
        })
        .returning()
        .all();

      if (!row) {
        throw new Error("falha ao inserir pedido — driver não retornou row");
      }
      return rowToOrder(row);
    },

    async list(filters?: OrderListQuery): Promise<OrderListResponse> {
      const conds: SQL[] = [];

      if (filters?.search) {
        const needle = `%${filters.search.toLowerCase()}%`;
        // Busca em cliente (NULL-safe via LOWER) e no payload JSON de itens.
        // Para o escopo do desafio LIKE no JSON é "good enough"; alternativa
        // mais correta seria json_each + EXISTS.
        const searchCond = or(
          like(sql`LOWER(${orders.cliente})`, needle),
          like(sql`LOWER(${orders.itens})`, needle),
        );
        if (searchCond) conds.push(searchCond);
      }

      if (filters?.status && filters.status.length > 0) {
        conds.push(inArray(orders.status, filters.status));
      }
      if (filters?.confidence && filters.confidence.length > 0) {
        conds.push(inArray(orders.confidence, filters.confidence));
      }
      if (filters?.from) {
        conds.push(gte(orders.dataEntrega, filters.from));
      }
      if (filters?.to) {
        conds.push(lte(orders.dataEntrega, filters.to));
      }

      const sortBy = filters?.sortBy ?? "createdAt";
      const direction = filters?.sortDir === "asc" ? asc : desc;

      const sortColumn =
        sortBy === "id"
          ? orders.id
          : sortBy === "cliente"
            ? // case-insensitive: ordena "padaria a" / "Padaria B" / "Açúcar"
              // sem o problema de maiúsculas virem antes de minúsculas
              sql`LOWER(${orders.cliente})`
            : sortBy === "itens"
              ? sql`json_array_length(${orders.itens})`
              : sortBy === "data_entrega"
                ? orders.dataEntrega
                : orders.createdAt;

      const whereClause = conds.length > 0 ? and(...conds) : undefined;
      const page = Math.max(1, filters?.page ?? 1);
      const offset = (page - 1) * PAGE_SIZE;

      // Count total filtrado (sem LIMIT/OFFSET) — uma query enxuta.
      const totalRow = db
        .select({ count: sql<number>`COUNT(*)` })
        .from(orders)
        .where(whereClause)
        .get();
      const total = totalRow?.count ?? 0;

      const rows = db
        .select()
        .from(orders)
        .where(whereClause)
        .orderBy(direction(sortColumn), desc(orders.id))
        .limit(PAGE_SIZE)
        .offset(offset)
        .all();

      return {
        orders: rows.map(rowToOrder),
        total,
        page,
        pageSize: PAGE_SIZE,
        totalPages: Math.ceil(total / PAGE_SIZE),
      };
    },

    async stats(): Promise<OrderStats> {
      const row = db
        .select({
          total: sql<number>`COUNT(*)`,
          awaiting: sql<number>`SUM(CASE WHEN ${orders.status} = 'aguardando_clarificacao' THEN 1 ELSE 0 END)`,
          structured: sql<number>`SUM(CASE WHEN ${orders.status} = 'estruturado' THEN 1 ELSE 0 END)`,
          pendingReview: sql<number>`SUM(CASE WHEN ${orders.status} = 'pendente_revisao' THEN 1 ELSE 0 END)`,
          confidenceSum: sql<number>`SUM(CASE ${orders.confidence} WHEN 'alta' THEN 1.0 WHEN 'media' THEN 0.5 ELSE 0 END)`,
        })
        .from(orders)
        .get();

      // Janelas pra delta: últimos 30 dias vs 30-60 dias atrás
      const periodSelect = (
        from: string,
        to: string | null,
      ) => {
        const range = to
          ? sql`${orders.createdAt} >= datetime('now', ${from}) AND ${orders.createdAt} < datetime('now', ${to})`
          : sql`${orders.createdAt} >= datetime('now', ${from})`;
        return db
          .select({
            total: sql<number>`COUNT(*)`,
            awaiting: sql<number>`SUM(CASE WHEN ${orders.status} = 'aguardando_clarificacao' THEN 1 ELSE 0 END)`,
            structured: sql<number>`SUM(CASE WHEN ${orders.status} = 'estruturado' THEN 1 ELSE 0 END)`,
            pendingReview: sql<number>`SUM(CASE WHEN ${orders.status} = 'pendente_revisao' THEN 1 ELSE 0 END)`,
            confidenceSum: sql<number>`SUM(CASE ${orders.confidence} WHEN 'alta' THEN 1.0 WHEN 'media' THEN 0.5 ELSE 0 END)`,
          })
          .from(orders)
          .where(range)
          .get();
      };
      const current = periodSelect("-30 days", null);
      const prior = periodSelect("-60 days", "-30 days");

      const currentAvgConf =
        (current?.total ?? 0) > 0
          ? (current?.confidenceSum ?? 0) / (current?.total ?? 1)
          : null;
      const priorAvgConf =
        (prior?.total ?? 0) > 0
          ? (prior?.confidenceSum ?? 0) / (prior?.total ?? 1)
          : null;

      // Para counts: só faz sentido mostrar delta se houve algum dado nos
      // dois períodos OU pelo menos um. Pra averageConfidence: só com dados
      // nos dois períodos.
      const total = row?.total ?? 0;
      return {
        total,
        awaiting: row?.awaiting ?? 0,
        structured: row?.structured ?? 0,
        pendingReview: row?.pendingReview ?? 0,
        averageConfidence:
          total > 0 ? (row?.confidenceSum ?? 0) / total : null,
        deltas: {
          total: (current?.total ?? 0) - (prior?.total ?? 0),
          awaiting: (current?.awaiting ?? 0) - (prior?.awaiting ?? 0),
          structured: (current?.structured ?? 0) - (prior?.structured ?? 0),
          pendingReview:
            (current?.pendingReview ?? 0) - (prior?.pendingReview ?? 0),
          averageConfidence:
            currentAvgConf !== null && priorAvgConf !== null
              ? currentAvgConf - priorAvgConf
              : null,
        },
      };
    },

    async analytics(): Promise<OrderAnalytics> {
      // ordersPerDay — últimos 30 dias.
      // Usamos `'localtime'` para agrupar por DATA LOCAL (TZ do servidor).
      // Sem isso, um pedido criado às 22h BRT entra no bucket UTC do dia seguinte.
      // SQLite 'localtime' respeita process.env.TZ (setar TZ=America/Sao_Paulo em produção).
      const perDay = db
        .select({
          date: sql<string>`DATE(${orders.createdAt}, 'localtime')`,
          count: sql<number>`COUNT(*)`,
        })
        .from(orders)
        .where(
          sql`DATE(${orders.createdAt}, 'localtime') >= DATE('now', '-30 days', 'localtime')`,
        )
        .groupBy(sql`DATE(${orders.createdAt}, 'localtime')`)
        .orderBy(sql`DATE(${orders.createdAt}, 'localtime') ASC`)
        .all();

      // distribuições + total + média de itens (uma query só, SUM/CASE)
      const dist = db
        .select({
          alta: sql<number>`SUM(CASE WHEN ${orders.confidence} = 'alta' THEN 1 ELSE 0 END)`,
          media: sql<number>`SUM(CASE WHEN ${orders.confidence} = 'media' THEN 1 ELSE 0 END)`,
          baixa: sql<number>`SUM(CASE WHEN ${orders.confidence} = 'baixa' THEN 1 ELSE 0 END)`,
          estruturado: sql<number>`SUM(CASE WHEN ${orders.status} = 'estruturado' THEN 1 ELSE 0 END)`,
          aguardando_clarificacao: sql<number>`SUM(CASE WHEN ${orders.status} = 'aguardando_clarificacao' THEN 1 ELSE 0 END)`,
          pendente_revisao: sql<number>`SUM(CASE WHEN ${orders.status} = 'pendente_revisao' THEN 1 ELSE 0 END)`,
          total: sql<number>`COUNT(*)`,
          avgItems: sql<number | null>`AVG(json_array_length(${orders.itens}))`,
        })
        .from(orders)
        .get();

      // topClientes (exclui null, vazio e whitespace)
      const topClientesRows = db
        .select({
          cliente: orders.cliente,
          count: sql<number>`COUNT(*)`,
        })
        .from(orders)
        .where(
          sql`${orders.cliente} IS NOT NULL AND TRIM(${orders.cliente}) != ''`,
        )
        .groupBy(orders.cliente)
        .orderBy(sql`COUNT(*) DESC`)
        .limit(10)
        .all();

      // topProdutos via json_each (unnest do JSON itens)
      const topProdutosRows = db.all(sql`
        SELECT json_extract(value, '$.produto') as produto, COUNT(*) as count
        FROM ${orders}, json_each(${orders.itens})
        GROUP BY produto
        ORDER BY count DESC
        LIMIT 10
      `) as Array<{ produto: string; count: number }>;

      // recentOrders — 5 últimos pedidos criados
      const recentOrdersRows = db
        .select()
        .from(orders)
        .orderBy(desc(orders.createdAt), desc(orders.id))
        .limit(5)
        .all();

      return {
        ordersPerDay: perDay,
        confidenceDistribution: {
          alta: dist?.alta ?? 0,
          media: dist?.media ?? 0,
          baixa: dist?.baixa ?? 0,
        },
        statusDistribution: {
          estruturado: dist?.estruturado ?? 0,
          aguardando_clarificacao: dist?.aguardando_clarificacao ?? 0,
          pendente_revisao: dist?.pendente_revisao ?? 0,
        },
        topClientes: topClientesRows
          .filter(
            (r): r is { cliente: string; count: number } =>
              r.cliente !== null && r.cliente.trim() !== "",
          )
          .map((r) => ({ cliente: r.cliente, count: r.count })),
        topProdutos: topProdutosRows,
        averageItemsPerOrder:
          (dist?.total ?? 0) > 0 ? (dist?.avgItems ?? 0) : null,
        recentOrders: recentOrdersRows.map(rowToOrder),
      };
    },

    async getById(id: number): Promise<Order> {
      const row = db.select().from(orders).where(eq(orders.id, id)).get();
      if (!row) throw new OrderNotFound(id);
      return rowToOrder(row);
    },

    async getClarificationRound(id: number): Promise<number> {
      const row = db
        .select({ clarificationRound: orders.clarificationRound })
        .from(orders)
        .where(eq(orders.id, id))
        .get();
      if (!row) throw new OrderNotFound(id);
      return row.clarificationRound;
    },

    async update(id: number, update: OrderUpdate): Promise<Order> {
      const [row] = db
        .update(orders)
        .set({
          cliente: update.extracted.cliente,
          itens: update.extracted.itens,
          dataEntrega: update.extracted.data_entrega,
          dataEntregaRaw: update.extracted.data_entrega_raw,
          confidence: update.extracted.confidence,
          warnings: update.extracted.warnings,
          clarificationQuestions: update.clarificationQuestions,
          ...(update.clarificationRound !== undefined && {
            clarificationRound: update.clarificationRound,
          }),
          status: update.status,
        })
        .where(eq(orders.id, id))
        .returning()
        .all();

      if (!row) throw new OrderNotFound(id);
      return rowToOrder(row);
    },

  };
}

function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    cliente: row.cliente,
    itens: row.itens,
    data_entrega: row.dataEntrega,
    data_entrega_raw: row.dataEntregaRaw,
    confidence: row.confidence,
    warnings: row.warnings,
    status: row.status,
    createdAt: normalizeCreatedAt(row.createdAt),
    clarification_questions: row.clarificationQuestions,
  };
}

/**
 * SQLite `CURRENT_TIMESTAMP` devolve "YYYY-MM-DD HH:MM:SS" (UTC, sem T nem Z).
 * Esse formato é parseado de forma inconsistente entre browsers (Chrome interpreta
 * como UTC, Safari/Firefox como local). Normalizamos pra ISO 8601 estrito com sufixo
 * Z para parse cross-browser determinístico.
 */
function normalizeCreatedAt(raw: string): string {
  if (raw.includes("T") && raw.endsWith("Z")) return raw;
  return `${raw.replace(" ", "T")}Z`;
}
