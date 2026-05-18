import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NoResults } from "./NoResults";

describe("NoResults", () => {
  it("mostra mensagem padrão sem botão quando não há onClear", () => {
    render(<NoResults />);
    expect(screen.getByText("Nenhum pedido encontrado")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Limpar/i }),
    ).not.toBeInTheDocument();
  });

  it("dispara onClear quando o botão é clicado", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<NoResults onClear={onClear} />);
    await user.click(screen.getByRole("button", { name: /Limpar/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
