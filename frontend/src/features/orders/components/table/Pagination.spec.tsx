import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./Pagination";

const getPageInput = () => screen.getByLabelText(/Número da página/i);

describe("Pagination", () => {
  it("não renderiza nada quando totalPages <= 1", () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onPageChange={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renderiza 'Página X de N' e botões", () => {
    render(<Pagination page={2} totalPages={5} onPageChange={vi.fn()} />);
    expect(getPageInput()).toHaveValue("2");
    expect(screen.getByText(/de 5/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Página anterior/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Próxima página/i }),
    ).toBeInTheDocument();
  });

  it("Anterior fica disabled na página 1", () => {
    render(<Pagination page={1} totalPages={5} onPageChange={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: /Página anterior/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Próxima página/i }),
    ).toBeEnabled();
  });

  it("Próximo fica disabled na última página", () => {
    render(<Pagination page={5} totalPages={5} onPageChange={vi.fn()} />);
    expect(
      screen.getByRole("button", { name: /Página anterior/i }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: /Próxima página/i }),
    ).toBeDisabled();
  });

  it("click no Próximo chama onPageChange(page+1)", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={2} totalPages={5} onPageChange={onPageChange} />,
    );
    await user.click(screen.getByRole("button", { name: /Próxima página/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("click no Anterior chama onPageChange(page-1)", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={3} totalPages={5} onPageChange={onPageChange} />,
    );
    await user.click(screen.getByRole("button", { name: /Página anterior/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("digitar página + Enter chama onPageChange com valor", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={1} totalPages={10} onPageChange={onPageChange} />,
    );
    const input = getPageInput();
    await user.clear(input);
    await user.type(input, "4{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it("input rejeita não-dígitos (filtra durante onChange)", async () => {
    const user = userEvent.setup();
    render(<Pagination page={1} totalPages={5} onPageChange={vi.fn()} />);
    const input = getPageInput();
    await user.clear(input);
    await user.type(input, "abc3xx");
    expect(input).toHaveValue("3");
  });

  it("clamp: valor acima de totalPages cai pra totalPages", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={1} totalPages={5} onPageChange={onPageChange} />,
    );
    const input = getPageInput();
    await user.clear(input);
    await user.type(input, "99{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it("clamp: valor 0 ou negativo cai pra 1", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={3} totalPages={5} onPageChange={onPageChange} />,
    );
    const input = getPageInput();
    await user.clear(input);
    await user.type(input, "0{Enter}");
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("valor vazio no blur cai de volta pra page atual", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <Pagination page={3} totalPages={5} onPageChange={onPageChange} />,
    );
    const input = getPageInput();
    await user.clear(input);
    await user.click(document.body); // blur via clicar fora
    expect(onPageChange).not.toHaveBeenCalled();
    expect(input).toHaveValue("3");
  });

  it("sincroniza com prop page quando muda externamente", () => {
    const { rerender } = render(
      <Pagination page={1} totalPages={5} onPageChange={vi.fn()} />,
    );
    expect(getPageInput()).toHaveValue("1");
    rerender(<Pagination page={4} totalPages={5} onPageChange={vi.fn()} />);
    expect(getPageInput()).toHaveValue("4");
  });
});
