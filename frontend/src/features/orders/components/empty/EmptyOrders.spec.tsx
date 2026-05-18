import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test/utils";
import { EmptyOrders } from "./EmptyOrders";

describe("EmptyOrders", () => {
  it("renderiza headline e CTA pra criar pedido", () => {
    renderWithProviders(<EmptyOrders />);
    expect(screen.getByText("Nenhum pedido ainda")).toBeInTheDocument();
    const cta = screen.getByRole("link", { name: /Criar primeiro pedido/i });
    expect(cta).toHaveAttribute("href", "/orders/new");
  });
});
