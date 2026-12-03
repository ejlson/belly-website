import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as intro from "@/lib/intro";

const root = join(__dirname, "..");

// Regression: INTRO_KEY was once imported into the server layout from the "use client" Loader
// module, so the inline script got a client reference instead of the string.
describe("intro contract", () => {
  it("exports INTRO_KEY and INTRO_EVENT as non-empty plain strings", () => {
    expect(typeof intro.INTRO_KEY).toBe("string");
    expect(intro.INTRO_KEY.length).toBeGreaterThan(0);
    expect(typeof intro.INTRO_EVENT).toBe("string");
    expect(intro.INTRO_EVENT.length).toBeGreaterThan(0);
  });

  it("every export of lib/intro is a string", () => {
    for (const [name, value] of Object.entries(intro)) expect(typeof value, name).toBe("string");
  });

  it("lib/intro.ts is not a client module", () => {
    const src = readFileSync(join(root, "lib/intro.ts"), "utf8");
    expect(src).not.toMatch(/^\s*["']use client["']/m);
  });

  it("app/layout.tsx imports INTRO_KEY from @/lib/intro and nowhere else", () => {
    const layout = readFileSync(join(root, "app/layout.tsx"), "utf8");
    expect(layout).toMatch(/import\s*\{[^}]*\bINTRO_KEY\b[^}]*\}\s*from\s*["']@\/lib\/intro["']/);
    const importsOfKey = [...layout.matchAll(/import\s*\{[^}]*\bINTRO_KEY\b[^}]*\}\s*from\s*["']([^"']+)["']/g)];
    expect(importsOfKey.map((m) => m[1])).toEqual(["@/lib/intro"]);
  });
});
