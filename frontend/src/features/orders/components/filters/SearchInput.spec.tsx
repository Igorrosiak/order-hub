import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SearchInput } from "./SearchInput";

describe("SearchInput", () => {
  it("dispara onChange (debounced) com o valor final após o delay", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SearchInput value="" onChange={onChange} debounceMs={50} />,
    );
    await user.type(screen.getByPlaceholderText(/Buscar/), "leite");

    await waitFor(
      () => {
        expect(onChange).toHaveBeenLastCalledWith("leite");
      },
      { timeout: 1500 },
    );
  });

  it("digita e onChange não dispara síncronamente (debounce)", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SearchInput value="" onChange={onChange} debounceMs={500} />,
    );
    await user.type(screen.getByPlaceholderText(/Buscar/), "le");
    // imediatamente após digitar, antes do delay completo
    expect(onChange).not.toHaveBeenCalled();
  });

  it("botão de limpar aparece quando há texto e zera valor", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchInput value="leite" onChange={onChange} />);
    const clear = screen.getByLabelText(/Limpar busca/i);
    await user.click(clear);
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("não mostra botão de limpar quando vazio", () => {
    render(<SearchInput value="" onChange={() => {}} />);
    expect(screen.queryByLabelText(/Limpar busca/i)).not.toBeInTheDocument();
  });

  it("sincroniza com mudanças externas de value", () => {
    const { rerender } = render(
      <SearchInput value="" onChange={() => {}} />,
    );
    rerender(<SearchInput value="carlos" onChange={() => {}} />);
    expect(screen.getByPlaceholderText(/Buscar/)).toHaveValue("carlos");
  });
});
