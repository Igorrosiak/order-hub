import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTheme } from "./useTheme";

const STORAGE_KEY = "order-hub:theme";

function mockMatchMedia(matchesDark: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql = {
    matches: matchesDark,
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: (
      _type: string,
      handler: (e: MediaQueryListEvent) => void,
    ) => listeners.add(handler),
    removeEventListener: (
      _type: string,
      handler: (e: MediaQueryListEvent) => void,
    ) => listeners.delete(handler),
    dispatchEvent: () => false,
    _trigger(next: boolean) {
      mql.matches = next;
      for (const h of listeners) {
        h({ matches: next } as MediaQueryListEvent);
      }
    },
  };
  vi.stubGlobal("matchMedia", (() => mql) as typeof window.matchMedia);
  // Make it available via window.matchMedia too (jsdom)
  (window as unknown as { matchMedia: typeof window.matchMedia }).matchMedia =
    (() => mql) as typeof window.matchMedia;
  return mql;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useTheme", () => {
  it("default = 'system' quando localStorage vazio", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("system");
  });

  it("resolvedTheme acompanha matchMedia em modo system (dark)", () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useTheme());
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("setTheme('dark') aplica .dark e persiste em localStorage", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());
    act(() => {
      result.current.setTheme("dark");
    });
    expect(result.current.theme).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBe("dark");
  });

  it("setTheme('light') remove .dark", () => {
    mockMatchMedia(false);
    document.documentElement.classList.add("dark");
    const { result } = renderHook(() => useTheme());
    act(() => {
      result.current.setTheme("light");
    });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("cycle: light → dark → system → light", () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());
    act(() => result.current.setTheme("light"));
    expect(result.current.theme).toBe("light");
    act(() => result.current.cycle());
    expect(result.current.theme).toBe("dark");
    act(() => result.current.cycle());
    expect(result.current.theme).toBe("system");
    act(() => result.current.cycle());
    expect(result.current.theme).toBe("light");
  });

  it("ao montar lê valor persistido em localStorage", () => {
    mockMatchMedia(false);
    localStorage.setItem(STORAGE_KEY, "dark");
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("dark");
    expect(result.current.resolvedTheme).toBe("dark");
  });

  it("em modo system reage a mudanças do matchMedia", () => {
    const mql = mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());
    expect(result.current.resolvedTheme).toBe("light");
    act(() => {
      mql._trigger(true);
    });
    expect(result.current.resolvedTheme).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
