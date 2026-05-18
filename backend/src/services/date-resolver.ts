/**
 * Resolve expressões temporais em PT-BR para ISO YYYY-MM-DD.
 *
 * Cobertura intencional (escopo do desafio):
 *  - "hoje"
 *  - "amanhã" / "amanha"
 *  - "depois de amanhã" / "depois de amanha"
 *  - dias da semana (segunda, terça/terca, quarta, quinta, sexta, sábado/sabado, domingo)
 *    → escolhe a próxima ocorrência futura (se hoje for o dia, vai para a próxima semana)
 *  - já no formato ISO YYYY-MM-DD → passa direto
 *
 * Fora de escopo (devolve null):
 *  - "próxima sexta", "daqui a 3 dias", "dia 15", etc.
 *
 * Quando o LLM já normalizou data_entrega para ISO, este resolver não é chamado.
 * Quando o LLM falhar (data_entrega null + data_entrega_raw preenchido),
 * tentamos aqui. Se também falhar, mantemos null + warning fica na extração.
 */

const WEEKDAY_INDEX: Record<string, number> = {
  domingo: 0,
  segunda: 1,
  "segunda-feira": 1,
  terca: 2,
  terça: 2,
  "terca-feira": 2,
  "terça-feira": 2,
  quarta: 3,
  "quarta-feira": 3,
  quinta: 4,
  "quinta-feira": 4,
  sexta: 5,
  "sexta-feira": 5,
  sabado: 6,
  sábado: 6,
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function resolveRelativeDate(
  expression: string | null,
  today: Date = new Date(),
): string | null {
  if (!expression) return null;
  const expr = expression.trim().toLowerCase();
  if (!expr) return null;

  if (ISO_DATE.test(expr)) return expr;

  if (expr === "hoje") return toIso(today);
  if (expr === "amanhã" || expr === "amanha") return toIso(addDays(today, 1));
  if (
    expr === "depois de amanhã" ||
    expr === "depois de amanha" ||
    expr === "depois-de-amanhã" ||
    expr === "depois-de-amanha"
  ) {
    return toIso(addDays(today, 2));
  }

  const weekday = WEEKDAY_INDEX[expr];
  if (weekday !== undefined) {
    return toIso(nextWeekday(today, weekday));
  }

  return null;
}

export function todayIso(today: Date = new Date()): string {
  return toIso(today);
}

function toIso(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Próxima ocorrência do dia da semana (mesmo dia da semana => próxima semana). */
function nextWeekday(from: Date, weekday: number): Date {
  const current = from.getDay();
  let diff = weekday - current;
  if (diff <= 0) diff += 7;
  return addDays(from, diff);
}
