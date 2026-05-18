import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("merges classnames and dedupes Tailwind conflicts", () => {
    const hidden = false as boolean;
    expect(cn("p-2", "p-4")).toBe("p-4");
    expect(cn("text-sm", hidden && "hidden", "font-bold")).toBe(
      "text-sm font-bold",
    );
  });

  it("handles arrays and objects from clsx", () => {
    expect(cn(["a", "b"], { c: true, d: false })).toBe("a b c");
  });

  it("returns empty string when given falsy inputs", () => {
    expect(cn(undefined, null, false, "")).toBe("");
  });
});
