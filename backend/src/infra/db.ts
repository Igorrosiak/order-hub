import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema.js";

export type Db = ReturnType<typeof createDb>;

export function createDb(dbPath: string) {
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  const db = drizzle(sqlite, { schema });

  applyMigrations(sqlite);

  return db;
}

/**
 * Bootstrap inline — para o escopo do desafio, evita drizzle-kit migrate em runtime.
 * Em produção real, trocar por drizzle-kit migrate + arquivos versionados em /drizzle.
 *
 * Idempotente: cria a tabela se não existir e adiciona colunas novas se a
 * tabela já existir de uma versão anterior do schema. Evita "stale DB"
 * quebrando o boot quando o desenvolvedor já tem dados de outra branch.
 */
function applyMigrations(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text_original TEXT NOT NULL,
      cliente TEXT,
      itens TEXT NOT NULL,
      data_entrega TEXT,
      data_entrega_raw TEXT,
      confidence TEXT NOT NULL CHECK (confidence IN ('alta','media','baixa')),
      warnings TEXT NOT NULL,
      clarification_questions TEXT NOT NULL DEFAULT '[]',
      clarification_round INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'estruturado'
        CHECK (status IN ('pendente_revisao','estruturado','aguardando_clarificacao')),
      created_at TEXT NOT NULL DEFAULT (CURRENT_TIMESTAMP)
    );
  `);

  ensureColumn(
    sqlite,
    "orders",
    "clarification_questions",
    "TEXT NOT NULL DEFAULT '[]'",
  );
  ensureColumn(
    sqlite,
    "orders",
    "clarification_round",
    "INTEGER NOT NULL DEFAULT 0",
  );
}

function ensureColumn(
  sqlite: Database.Database,
  table: string,
  column: string,
  ddl: string,
) {
  const rows = sqlite
    .prepare(`PRAGMA table_info(${table})`)
    .all() as { name: string }[];
  if (rows.some((r) => r.name === column)) return;
  sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl};`);
}
