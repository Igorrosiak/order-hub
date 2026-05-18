/**
 * Cores semânticas dos charts. Usam CSS variables do tema —
 * mudam automaticamente em dark mode.
 */
export const CHART_COLORS = {
  primary: "var(--color-primary)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  destructive: "var(--color-destructive)",
  muted: "var(--color-muted-foreground)",
  accent: "var(--color-accent-foreground)",
  border: "var(--color-border)",
  background: "var(--color-background)",
  foreground: "var(--color-foreground)",
} as const;

/** Estilo padrão pro <Tooltip> do Recharts. */
export const TOOLTIP_STYLE = {
  backgroundColor: CHART_COLORS.background,
  border: `1px solid ${CHART_COLORS.border}`,
  borderRadius: "0.5rem",
  fontSize: "0.75rem",
  color: CHART_COLORS.foreground,
} as const;

export const TOOLTIP_ITEM_STYLE = {
  color: CHART_COLORS.foreground,
} as const;

export const TOOLTIP_LABEL_STYLE = {
  color: CHART_COLORS.muted,
  fontSize: "0.7rem",
  marginBottom: "0.25rem",
} as const;
