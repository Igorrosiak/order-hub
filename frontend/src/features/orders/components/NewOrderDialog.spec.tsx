import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route, Routes } from "react-router-dom";
import type { OrderResponse } from "@order-hub/schemas";
import { renderWithProviders } from "@/test/utils";
import { NewOrderDialog } from "./NewOrderDialog";

function makeOrder(overrides: Partial<OrderResponse> = {}): OrderResponse {
  return {
    id: 42,
    cliente: "Cliente X",
    itens: [
      { produto: "leite", quantidade: 10, unidade: "caixa", observacao: null },
    ],
    data_entrega: "2026-05-20",
    data_entrega_raw: null,
    confidence: "alta",
    warnings: [],
    status: "estruturado",
    createdAt: "2026-05-17T10:00:00Z",
    clarification_questions: [],
    ...overrides,
  };
}

function mockCreateResponse(order: OrderResponse) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      text: () => Promise.resolve(JSON.stringify(order)),
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("NewOrderDialog", () => {
  it("trigger padrão tem texto 'Novo pedido'", () => {
    renderWithProviders(<NewOrderDialog />);
    expect(
      screen.getByRole("button", { name: /Novo pedido/i }),
    ).toBeInTheDocument();
  });

  it("abre o modal ao clicar no trigger", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewOrderDialog />);
    await user.click(screen.getByRole("button", { name: /Novo pedido/i }));
    expect(
      screen.getByRole("dialog", { name: /Novo pedido/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Descreva o pedido/i)).toBeInTheDocument();
  });

  it("submit com status 'estruturado' fecha o modal e NÃO navega", async () => {
    const user = userEvent.setup();
    mockCreateResponse(makeOrder({ status: "estruturado" }));

    renderWithProviders(
      <Routes>
        <Route path="/" element={<NewOrderDialog />} />
        <Route path="/orders/:id" element={<div>DETALHE_PEDIDO</div>} />
      </Routes>,
      { routerProps: { initialEntries: ["/"] } },
    );

    await user.click(screen.getByRole("button", { name: /Novo pedido/i }));
    await user.type(
      screen.getByLabelText(/Descreva o pedido/i),
      "10 caixas de leite",
    );
    await user.click(screen.getByRole("button", { name: /Criar pedido/i }));

    // Modal fecha
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    // Não navegou pra detalhe
    expect(screen.queryByText("DETALHE_PEDIDO")).not.toBeInTheDocument();
  });

  it("submit com status 'aguardando_clarificacao' navega pra /orders/:id", async () => {
    const user = userEvent.setup();
    mockCreateResponse(makeOrder({ id: 99, status: "aguardando_clarificacao" }));

    renderWithProviders(
      <Routes>
        <Route path="/" element={<NewOrderDialog />} />
        <Route path="/orders/:id" element={<div>DETALHE_PEDIDO</div>} />
      </Routes>,
      { routerProps: { initialEntries: ["/"] } },
    );

    await user.click(screen.getByRole("button", { name: /Novo pedido/i }));
    await user.type(
      screen.getByLabelText(/Descreva o pedido/i),
      "5 fardos de algo ambíguo",
    );
    await user.click(screen.getByRole("button", { name: /Criar pedido/i }));

    await waitFor(() => {
      expect(screen.getByText("DETALHE_PEDIDO")).toBeInTheDocument();
    });
  });
});
