import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OrderStats } from "@order-hub/schemas";
import { renderWithProviders } from "@/test/utils";
import { StatsCardsRow } from "./StatsCardsRow";

const EMPTY_DELTAS = {
  total: 0,
  awaiting: 0,
  structured: 0,
  pendingReview: 0,
  averageConfidence: null,
};

function mockFetchStats(stats: OrderStats) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify(stats)),
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("StatsCardsRow", () => {
  it("renderiza valores numéricos quando o fetch resolve", async () => {
    mockFetchStats({
      total: 10,
      awaiting: 3,
      structured: 5,
      pendingReview: 2,
      averageConfidence: 0.75,
      deltas: EMPTY_DELTAS,
    });
    renderWithProviders(<StatsCardsRow />);

    await waitFor(() => {
      expect(screen.getByText("10")).toBeInTheDocument();
    });
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("labels dos 4 cards (sem 'Confiança média') estão presentes", async () => {
    mockFetchStats({
      total: 1,
      awaiting: 0,
      structured: 1,
      pendingReview: 0,
      averageConfidence: 1,
      deltas: EMPTY_DELTAS,
    });
    renderWithProviders(<StatsCardsRow />);

    await waitFor(() => {
      expect(screen.getByText("Total")).toBeInTheDocument();
    });
    expect(screen.getByText("A revisar")).toBeInTheDocument();
    expect(screen.getByText("Estruturados")).toBeInTheDocument();
    expect(screen.getByText("Mal estruturados")).toBeInTheDocument();
    expect(screen.queryByText("Confiança média")).not.toBeInTheDocument();
  });

  it("mostra delta positivo com seta verde quando há mudança", async () => {
    mockFetchStats({
      total: 10,
      awaiting: 0,
      structured: 10,
      pendingReview: 0,
      averageConfidence: 1,
      deltas: {
        total: 5,
        awaiting: 0,
        structured: 5,
        pendingReview: 0,
        averageConfidence: 0.1,
      },
    });
    renderWithProviders(<StatsCardsRow />);

    await waitFor(() => {
      expect(screen.getAllByText("+5").length).toBeGreaterThan(0);
    });
  });
});
