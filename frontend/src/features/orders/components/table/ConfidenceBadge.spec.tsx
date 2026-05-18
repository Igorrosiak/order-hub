import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConfidenceBadge } from "./ConfidenceBadge";

describe("ConfidenceBadge", () => {
  it("renderiza label PT-BR para cada nível", () => {
    const { rerender } = render(<ConfidenceBadge confidence="alta" />);
    expect(screen.getByText("Alta")).toBeInTheDocument();
    rerender(<ConfidenceBadge confidence="media" />);
    expect(screen.getByText("Média")).toBeInTheDocument();
    rerender(<ConfidenceBadge confidence="baixa" />);
    expect(screen.getByText("Baixa")).toBeInTheDocument();
  });
});
