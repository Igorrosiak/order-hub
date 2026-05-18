import { useCallback, useEffect, useState } from "react";
import { useMediaQuery } from "./useMediaQuery";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "order-hub:theme";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

function readStored(): Theme {
  if (typeof window === "undefined") return "system";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }
  return "system";
}

function applyTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  if (resolved === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => readStored());
  const systemPrefersDark = useMediaQuery(SYSTEM_DARK_QUERY);

  // `resolvedTheme` é estado derivado de `theme` + system pref — calcula
  // direto a cada render em vez de duplicar via useState (que precisaria
  // setState em effect e violaria react-hooks/set-state-in-effect).
  const resolvedTheme: ResolvedTheme =
    theme === "system" ? (systemPrefersDark ? "dark" : "light") : theme;

  // Único side effect: refletir o tema resolvido no DOM (classe .dark).
  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  const setTheme = useCallback((next: Theme) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  }, []);

  const cycle = useCallback(() => {
    setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
  }, [theme, setTheme]);

  return { theme, resolvedTheme, setTheme, cycle };
}
