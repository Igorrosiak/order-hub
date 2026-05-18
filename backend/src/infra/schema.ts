import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { ClarificationQuestion, OrderItem } from "@order-hub/schemas";

export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  textOriginal: text("text_original").notNull(),
  cliente: text("cliente"), // null permitido — "desconhecido" não é default
  itens: text("itens", { mode: "json" }).notNull().$type<OrderItem[]>(),
  dataEntrega: text("data_entrega"), // ISO YYYY-MM-DD ou null
  dataEntregaRaw: text("data_entrega_raw"),
  confidence: text("confidence", { enum: ["alta", "media", "baixa"] }).notNull(),
  warnings: text("warnings", { mode: "json" }).notNull().$type<string[]>(),
  clarificationQuestions: text("clarification_questions", { mode: "json" })
    .notNull()
    .$type<ClarificationQuestion[]>(),
  clarificationRound: integer("clarification_round").notNull().default(0),
  status: text("status", {
    enum: ["pendente_revisao", "estruturado", "aguardando_clarificacao"],
  })
    .notNull()
    .default("estruturado"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
});

export type OrderRow = typeof orders.$inferSelect;
export type NewOrderRow = typeof orders.$inferInsert;
