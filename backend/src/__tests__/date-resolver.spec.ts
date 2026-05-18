import { describe, expect, it } from "vitest";
import { resolveRelativeDate, todayIso } from "../services/date-resolver.js";

const TODAY = new Date(2026, 4, 15); // 2026-05-15 (sexta-feira)

describe("date-resolver", () => {
  it("retorna null para entrada nula ou vazia", () => {
    expect(resolveRelativeDate(null, TODAY)).toBeNull();
    expect(resolveRelativeDate("", TODAY)).toBeNull();
    expect(resolveRelativeDate("   ", TODAY)).toBeNull();
  });

  it('resolve "hoje"', () => {
    expect(resolveRelativeDate("hoje", TODAY)).toBe("2026-05-15");
  });

  it('resolve "amanhã" e "amanha"', () => {
    expect(resolveRelativeDate("amanhã", TODAY)).toBe("2026-05-16");
    expect(resolveRelativeDate("amanha", TODAY)).toBe("2026-05-16");
  });

  it('resolve "depois de amanhã"', () => {
    expect(resolveRelativeDate("depois de amanhã", TODAY)).toBe("2026-05-17");
    expect(resolveRelativeDate("depois de amanha", TODAY)).toBe("2026-05-17");
  });

  it("resolve dias da semana para a próxima ocorrência futura", () => {
    // hoje é sexta (15/05) → sábado = 16/05, segunda = 18/05
    expect(resolveRelativeDate("sábado", TODAY)).toBe("2026-05-16");
    expect(resolveRelativeDate("segunda", TODAY)).toBe("2026-05-18");
    expect(resolveRelativeDate("quarta", TODAY)).toBe("2026-05-20");
    expect(resolveRelativeDate("domingo", TODAY)).toBe("2026-05-17");
  });

  it("para o mesmo dia da semana, vai para a próxima semana", () => {
    // hoje é sexta → "sexta" significa próxima sexta (22/05)
    expect(resolveRelativeDate("sexta", TODAY)).toBe("2026-05-22");
  });

  it("aceita variantes acentuadas e sem acento", () => {
    expect(resolveRelativeDate("terça", TODAY)).toBe("2026-05-19");
    expect(resolveRelativeDate("terca", TODAY)).toBe("2026-05-19");
    expect(resolveRelativeDate("sábado", TODAY)).toBe("2026-05-16");
    expect(resolveRelativeDate("sabado", TODAY)).toBe("2026-05-16");
  });

  it("é case-insensitive", () => {
    expect(resolveRelativeDate("AMANHÃ", TODAY)).toBe("2026-05-16");
    expect(resolveRelativeDate("Sábado", TODAY)).toBe("2026-05-16");
  });

  it("passa direto se já estiver em formato ISO YYYY-MM-DD", () => {
    expect(resolveRelativeDate("2026-12-25", TODAY)).toBe("2026-12-25");
  });

  it("retorna null para expressões não cobertas", () => {
    expect(resolveRelativeDate("próxima semana", TODAY)).toBeNull();
    expect(resolveRelativeDate("daqui a 3 dias", TODAY)).toBeNull();
    expect(resolveRelativeDate("dia 15", TODAY)).toBeNull();
  });

  it("todayIso usa a data atual e formata YYYY-MM-DD", () => {
    expect(todayIso(TODAY)).toBe("2026-05-15");
    expect(todayIso(new Date(2024, 0, 1))).toBe("2024-01-01");
  });
});
