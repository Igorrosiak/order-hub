import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge, statusLabel } from "./StatusBadge";

describe("StatusBadge", () => {
  it("renderiza label para cada status", () => {
    const { rerender } = render(<StatusBadge status="estruturado" />);
    expect(screen.getByText("Estruturado")).toBeInTheDocument();
    rerender(<StatusBadge status="aguardando_clarificacao" />);
    expect(screen.getByText("A revisar")).toBeInTheDocument();
    rerender(<StatusBadge status="pendente_revisao" />);
    expect(screen.getByText("Mal estruturado")).toBeInTheDocument();
  });

  it("statusLabel devolve label legível", () => {
    expect(statusLabel("estruturado")).toBe("Estruturado");
    expect(statusLabel("aguardando_clarificacao")).toBe("A revisar");
    expect(statusLabel("pendente_revisao")).toBe("Mal estruturado");
  });
});
