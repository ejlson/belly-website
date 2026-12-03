import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

/** Every .ts/.tsx/.css file under a source dir (relative to the website root). */
function sources(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const rel = join(dir, name);
    if (statSync(join(root, rel)).isDirectory()) return sources(rel);
    return /\.(tsx?|css)$/.test(name) ? [rel] : [];
  });
}

// The red "curtain" transition was replaced by a fade & rise (Web Animations API) in app/template.tsx.
describe("page transition", () => {
  const template = read("app/template.tsx");

  it("leaves no stale curtain references in app/, components/, lib/ or SPEC.md", () => {
    const files = [...sources("app"), ...sources("components"), ...sources("lib"), "SPEC.md"];
    expect(files.length).toBeGreaterThan(1);
    for (const f of files) expect(read(f), f).not.toMatch(/curtain/i);
  });

  it("app/template.tsx is a client module using the shared easeSoft from @/lib/motion", () => {
    expect(template).toMatch(/^\s*["']use client["']/);
    expect(template).toMatch(/import\s*\{[^}]*\beaseSoft\b[^}]*\}\s*from\s*["']@\/lib\/motion["']/);
  });

  it("skips under reduced motion and on first load", () => {
    expect(template).toMatch(/\buseReducedMotion\s*\(/);
    // The flag is only set after mount, so the first page never animates.
    expect(template).toMatch(/window\.__bellyMounted\s*=\s*true/);
    expect(template).toMatch(/if\s*\(!navigated\s*\|\|\s*reduced/);
  });

  it("drops the rise for #section links so the scroll target lands under the nav", () => {
    expect(template).toMatch(/const rise = !toSection && !window\.location\.hash/);
  });

  it("leaves no fill behind, so no transform traps fixed children", () => {
    expect(template).not.toMatch(/fill:/);
  });

  it("SPEC item 10 matches the duration and rise distance in the template", () => {
    const duration = template.match(/const DURATION = (\d+)/)?.[1];
    const rise = template.match(/const RISE = (\d+)/)?.[1];
    expect(duration, "DURATION in template").toBeDefined();
    expect(rise, "RISE in template").toBeDefined();
    const item = read("SPEC.md").match(/^10\.\s.*$/m)?.[0];
    expect(item, "SPEC.md item 10").toBeDefined();
    expect(item).toMatch(/page transitions/i);
    expect(item).toContain(`${duration}ms`);
    expect(item).toContain(`${rise}px`);
  });
});
