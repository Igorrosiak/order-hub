/**
 * Utils puros — NÃO viram hooks. Hook só quando há estado/cache/lifecycle.
 */
import { parseISO } from "date-fns";
import type { Confidence, Unidade } from "@order-hub/schemas";

const DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formata uma data calendário (YYYY-MM-DD, timezone-naive) para pt-BR.
 * Usa parseISO da date-fns que interpreta a string como midnight LOCAL —
 * o que casa com a semântica de "dia do calendário" do backend.
 */
export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  if (!ISO_DATE.test(iso)) return iso;
  const parsed = parseISO(iso);
  // Regex aceita "2026-13-45" (sintaticamente ok, semanticamente impossível);
  // parseISO devolve Invalid Date e o Intl.DateTimeFormat lançaria RangeError.
  if (Number.isNaN(parsed.getTime())) return iso;
  return DATE_FORMATTER.format(parsed);
}

/**
 * Formata um timestamp UTC (ISO 8601 com Z) para a TZ local do browser.
 * Assume input no formato canônico do backend (`createdAt` sempre vem com Z).
 */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR");
}

export function confidenceLabel(c: Confidence): string {
  return { alta: "Alta", media: "Média", baixa: "Baixa" }[c];
}

export function confidenceVariant(
  c: Confidence,
): "success" | "warning" | "destructive" {
  return { alta: "success", media: "warning", baixa: "destructive" }[c] as
    | "success"
    | "warning"
    | "destructive";
}

/**
 * Display amigável para o enum de unidade.
 * O enum usa ASCII por consistência ("duzia"); aqui devolvemos com acento.
 */
const UNIDADE_LABEL: Record<Unidade, string> = {
  caixa: "caixa",
  fardo: "fardo",
  pacote: "pacote",
  saco: "saco",
  garrafa: "garrafa",
  lata: "lata",
  duzia: "dúzia",
  unidade: "unidade",
  litro: "litro",
  kg: "kg",
  desconhecida: "?",
};

export function formatUnidade(u: Unidade | null): string {
  if (u === null) return "";
  return UNIDADE_LABEL[u];
}

// Unidades invariáveis no plural (símbolos / abreviações).
const UNIDADE_INVARIAVEL = new Set<Unidade>(["kg", "desconhecida"]);

export function formatItemQuantity(
  quantidade: number | null,
  unidade: Unidade | null,
): string {
  const qty = quantidade ?? "?";
  if (unidade === null) return String(qty);
  const base = UNIDADE_LABEL[unidade];
  const plural =
    typeof quantidade === "number" &&
    quantidade > 1 &&
    !UNIDADE_INVARIAVEL.has(unidade)
      ? `${base}s`
      : base;
  return `${qty} ${plural}`;
}
