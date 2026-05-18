import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DateRangeFilter } from "./DateRangeFilter";

beforeEach(() => {
  // Congela o "hoje" pra testar presets deterministicamente
  vi.setSystemTime(new Date("2026-05-16T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("DateRangeFilter — trigger label", () => {
  it("mostra 'Período' quando sem datas", () => {
    render(<DateRangeFilter from={null} to={null} onChange={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: /Período de entrega/i }),
    ).toHaveTextContent("Período");
  });

  it("mostra range formatado quando from+to preenchidos", () => {
    render(
      <DateRangeFilter
        from="2026-05-10"
        to="2026-05-20"
        onChange={vi.fn()}
      />,
    );
    const btn = screen.getByRole("button", { name: /Período de entrega/i });
    expect(btn.textContent).toMatch(/10 mai.*20 mai/);
  });

  it("mostra 'de X' quando só from", () => {
    render(<DateRangeFilter from="2026-05-10" to={null} onChange={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: /Período de entrega/i }).textContent,
    ).toMatch(/de 10 mai/);
  });

  it("mostra 'até X' quando só to", () => {
    render(<DateRangeFilter from={null} to="2026-05-20" onChange={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: /Período de entrega/i }).textContent,
    ).toMatch(/até 20 mai/);
  });

  it("X interno limpa o range sem abrir o popover", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DateRangeFilter
        from="2026-05-10"
        to="2026-05-20"
        onChange={onChange}
      />,
    );
    await user.click(screen.getByLabelText(/Remover período/i));
    expect(onChange).toHaveBeenCalledWith({ from: null, to: null });
  });
});

describe("DateRangeFilter — presets", () => {
  it("preset 'Hoje' aplica from=to=hoje", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangeFilter from={null} to={null} onChange={onChange} />);
    await user.click(
      screen.getByRole("button", { name: /Período de entrega/i }),
    );
    await user.click(screen.getByRole("button", { name: "Hoje" }));
    expect(onChange).toHaveBeenCalledWith({
      from: "2026-05-16",
      to: "2026-05-16",
    });
  });

  it("preset 'Amanhã' aplica from=to=amanhã", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangeFilter from={null} to={null} onChange={onChange} />);
    await user.click(
      screen.getByRole("button", { name: /Período de entrega/i }),
    );
    await user.click(screen.getByRole("button", { name: "Amanhã" }));
    expect(onChange).toHaveBeenCalledWith({
      from: "2026-05-17",
      to: "2026-05-17",
    });
  });

  it("preset 'Próximos 7 dias' cobre hoje+6", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangeFilter from={null} to={null} onChange={onChange} />);
    await user.click(
      screen.getByRole("button", { name: /Período de entrega/i }),
    );
    await user.click(screen.getByRole("button", { name: "Próximos 7 dias" }));
    expect(onChange).toHaveBeenCalledWith({
      from: "2026-05-16",
      to: "2026-05-22",
    });
  });

  it("preset 'Este mês' cobre mês inteiro", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateRangeFilter from={null} to={null} onChange={onChange} />);
    await user.click(
      screen.getByRole("button", { name: /Período de entrega/i }),
    );
    await user.click(screen.getByRole("button", { name: "Este mês" }));
    expect(onChange).toHaveBeenCalledWith({
      from: "2026-05-01",
      to: "2026-05-31",
    });
  });

  it("'Limpar período' dentro do popover zera o range", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DateRangeFilter
        from="2026-05-10"
        to="2026-05-20"
        onChange={onChange}
      />,
    );
    await user.click(
      screen.getByRole("button", { name: /Período de entrega/i }),
    );
    // Match exato com a string textual (não o aria-label do X interno)
    await user.click(screen.getByRole("button", { name: "Limpar período" }));
    expect(onChange).toHaveBeenCalledWith({ from: null, to: null });
  });
});
