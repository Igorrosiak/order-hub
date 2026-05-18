import { describe, expect, it } from "vitest";
import {
  confidenceLabel,
  confidenceVariant,
  formatDate,
  formatDateTime,
  formatItemQuantity,
  formatUnidade,
} from "./format";

describe("formatDate", () => {
  it("formats ISO date to pt-BR dd/mm/yyyy", () => {
    expect(formatDate("2026-05-16")).toBe("16/05/2026");
  });

  it("returns em-dash for null", () => {
    expect(formatDate(null)).toBe("—");
  });

  it("returns raw input when not in YYYY-MM-DD shape", () => {
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });

  it("returns raw input for impossible calendar dates", () => {
    // regex aceita "2026-13-45" mas parseISO devolve Invalid Date;
    // o guard evita o RangeError do Intl.DateTimeFormat.
    expect(formatDate("2026-13-45")).toBe("2026-13-45");
    expect(formatDate("2026-02-30")).toBe("2026-02-30");
  });
});

describe("formatDateTime", () => {
  it("formats ISO timestamp using pt-BR locale", () => {
    const out = formatDateTime("2026-05-16T13:45:00Z");
    // Locale varies by host TZ; assert it contains date markers
    expect(out).toMatch(/2026/);
  });

  it("não devolve 'Invalid Date' pra ISO 8601 canônico com Z", () => {
    // Defesa de contrato: backend normaliza pra ISO com Z; se algum dia
    // a normalização quebrar, esse teste pega antes do bug chegar na UI.
    const out = formatDateTime("2026-05-18T14:32:00Z");
    expect(out).not.toMatch(/invalid/i);
  });
});

describe("confidenceLabel / confidenceVariant", () => {
  it("maps each confidence value to the right PT-BR label", () => {
    expect(confidenceLabel("alta")).toBe("Alta");
    expect(confidenceLabel("media")).toBe("Média");
    expect(confidenceLabel("baixa")).toBe("Baixa");
  });

  it("maps each confidence to its badge variant", () => {
    expect(confidenceVariant("alta")).toBe("success");
    expect(confidenceVariant("media")).toBe("warning");
    expect(confidenceVariant("baixa")).toBe("destructive");
  });
});

describe("formatUnidade", () => {
  it("returns accented forms (dúzia)", () => {
    expect(formatUnidade("duzia")).toBe("dúzia");
  });

  it("returns ? for 'desconhecida'", () => {
    expect(formatUnidade("desconhecida")).toBe("?");
  });

  it("returns empty string for null", () => {
    expect(formatUnidade(null)).toBe("");
  });
});

describe("formatItemQuantity", () => {
  it("singular when quantity is 1", () => {
    expect(formatItemQuantity(1, "caixa")).toBe("1 caixa");
  });

  it("pluralizes with 's' when quantity > 1", () => {
    expect(formatItemQuantity(3, "caixa")).toBe("3 caixas");
    expect(formatItemQuantity(2, "fardo")).toBe("2 fardos");
    expect(formatItemQuantity(12, "unidade")).toBe("12 unidades");
    expect(formatItemQuantity(2, "duzia")).toBe("2 dúzias");
  });

  it("does NOT pluralize 'kg' (invariable)", () => {
    expect(formatItemQuantity(5, "kg")).toBe("5 kg");
  });

  it("does NOT pluralize 'desconhecida' (?)", () => {
    expect(formatItemQuantity(7, "desconhecida")).toBe("7 ?");
  });

  it("handles null quantity with singular unit", () => {
    expect(formatItemQuantity(null, "caixa")).toBe("? caixa");
  });

  it("handles null unit without trailing space concerns", () => {
    expect(formatItemQuantity(3, null)).toBe("3");
    expect(formatItemQuantity(null, null)).toBe("?");
  });
});
