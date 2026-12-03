import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const css = read("app/globals.css");

function sources(dir: string): string[] {
  return readdirSync(join(root, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(root, p)).isDirectory() ? sources(p) : /\.(tsx?|css)$/.test(f) ? [p] : [];
  });
}

describe("BELLY wordmark", () => {
  it("loads the Adobe Fonts kit with Gertie in the layout head", () => {
    expect(read("app/layout.tsx")).toContain('href="https://use.typekit.net/pev2vne.css"');
  });

  it("sets the wordmark in Gertie at its only weight, sized from --wm in the old PNG's box", () => {
    const rule = css.match(/\n\.wordmark\s*\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toMatch(/font-family:\s*"gertie"/);
    expect(rule).toMatch(/font-weight:\s*900/);
    expect(rule).toMatch(/font-size:\s*calc\(var\(--wm\) \/ 4\)/);
    expect(rule).toMatch(/aspect-ratio:\s*900 \/ 224/);
    expect(rule).toMatch(/color:\s*var\(--red\)/);
  });

  it("no longer uses the logo image anywhere", () => {
    for (const f of [...sources("app"), ...sources("components"), ...sources("lib")]) {
      const src = read(f);
      expect(src, f).not.toMatch(/belly-logo|img\.logo\b|logoWhite/);
    }
  });

  it("names the logo for assistive tech only where nothing else does", () => {
    const mark = read("components/Wordmark.tsx");
    expect(mark).toMatch(/role: "img", "aria-label": label/);
    expect(mark).toMatch(/"aria-hidden": true/);
    expect(read("components/Nav.tsx")).toMatch(/aria-label="Belly, home"[\s\S]*<Wordmark \/>/);
    expect(read("components/Footer.tsx")).toContain('<Wordmark label="Belly" />');
  });
});

/** The declarations of the first rule whose selector is exactly `sel` (after `from`, if given). */
function rule(sel: string, from = 0): string {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.slice(from).match(new RegExp(`(?:^|[\\n{}])\\s*${esc}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
}
const media = (q: string) => css.indexOf(`@media (${q})`);

describe("BELLY wordmark: each placement keeps the old logo's size", () => {
  it("nav: 92px, 76px on phones, 64px on the smallest phones", () => {
    expect(rule(".nav__logo .wordmark")).toMatch(/--wm:\s*92px/);
    expect(media("max-width: 600px")).toBeGreaterThan(-1);
    expect(rule(".nav__logo .wordmark", media("max-width: 600px"))).toMatch(/--wm:\s*76px/);
    expect(rule(".nav__logo .wordmark", media("max-width: 380px"))).toMatch(/--wm:\s*64px/);
  });

  it("nav over the hero: follows --lw", () => {
    expect(rule("html[data-nav-over-hero] .nav__logo .wordmark")).toMatch(/--wm:\s*var\(--lw\)/);
  });

  it("footer: 200px, 150px in the narrow layout", () => {
    const base = css.indexOf(".footer__logo .wordmark");
    expect(rule(".footer__logo .wordmark")).toMatch(/--wm:\s*200px/);
    const narrow = css.indexOf(".footer__logo .wordmark", base + 1);
    expect(narrow).toBeGreaterThan(base);
    expect(css.lastIndexOf("@media", narrow)).toBeGreaterThan(base);
    expect(rule(".footer__logo .wordmark", base + 1)).toMatch(/--wm:\s*150px/);
  });

  it("loader: the same clamp as the old image, on the wordmark span", () => {
    expect(rule(".loader__logo")).toMatch(/--wm:\s*clamp\(200px, 34vw, 480px\)/);
    const loader = read("components/Loader.tsx");
    expect(loader).toMatch(/<motion\.span[^>]*aria-hidden="true"[^>]*className="wordmark loader__logo"/);
    expect(loader).toMatch(/className="wordmark loader__logo"[\s\S]*?>\s*BELLY\s*<\/motion\.span>/);
  });

  it("story and menu headers: 220px (story names it, menu hides it beside its h1)", () => {
    expect(read("app/story/page.tsx")).toContain('<Wordmark label="Belly" width="220px" />');
    expect(read("app/menu/page.tsx")).toContain('<Wordmark width="220px" />');
  });

  it("home collage ghost: 110% of the section incl. gutters, measured against .collage as a container", () => {
    expect(rule(".collage")).toMatch(/container-type:\s*inline-size/);
    const ghost = rule(".collage__ghost");
    expect(ghost).toMatch(/--wm:\s*calc\(1\.1 \* \(100cqw \+ 2 \* var\(--gutter\)\)\)/);
    expect(ghost).not.toMatch(/(^|[;\s])width:/);
    expect(read("app/page.tsx")).toMatch(/<Wordmark className="collage__ghost" style=\{\{ transform: "translateX\(-50%\)" \}\} \/>/);
  });

  it("gallery ghost: full width of its own inline-size container, hidden from assistive tech", () => {
    expect(rule(".gal__ghost")).toMatch(/container-type:\s*inline-size/);
    expect(rule(".gal__ghost .wordmark")).toMatch(/--wm:\s*100cqw/);
    expect(read("components/GalleryView.tsx")).toMatch(/<Wordmark \/>/);
  });

  it("no placement sets width directly, which would bypass --wm and break the font-size link", () => {
    for (const sel of [".nav__logo .wordmark", ".footer__logo .wordmark", ".loader__logo", ".collage__ghost", ".gal__ghost .wordmark"]) {
      expect(rule(sel), sel).not.toMatch(/(^|[;\s])width:/);
    }
  });

  it("Wordmark keeps the base class, adds extras, and lets style follow the width prop", () => {
    const mark = read("components/Wordmark.tsx");
    expect(mark).toContain('className={className ? `wordmark ${className}` : "wordmark"}');
    expect(mark).toMatch(/style=\{\{ \.\.\.size, \.\.\.style \}\}/);
    expect(mark).toMatch(/>\s*BELLY\s*</);
  });
});

describe("BELLY wordmark: its registered --wm stays apart from the gallery's --w", () => {
  // @property is global: a registered <length> would make a percentage invalid at computed-value
  // time, silently falling back to the 92px initial value. The gallery collage sizes its items
  // with --w as a percentage, so the wordmark must use its own name and --w must stay unregistered.
  it("registers only --wm, and the wordmark never reads --w", () => {
    expect(css).toMatch(/@property --wm\s*\{[^}]*syntax:\s*"<length>"/);
    expect(css).not.toMatch(/@property --w\s*\{/);
    for (const sel of ["\n.wordmark", ".nav__logo .wordmark", ".footer__logo .wordmark", ".loader__logo", ".collage__ghost", ".gal__ghost .wordmark"]) {
      expect(rule(sel.trim()), sel).not.toMatch(/--w\b(?!m)|var\(--w\)/);
    }
    expect(read("components/Wordmark.tsx")).not.toMatch(/["']--w["']/);
  });

  it("the gallery collage still sizes its items with a percentage --w", () => {
    expect(read("components/GalleryView.tsx")).toMatch(/\["--w" as string\]:\s*`\$\{p\.at\.width\}%`/);
    expect(rule(".gal--collage .gal__item")).toMatch(/width:\s*var\(--w\)/);
  });

  it("no other element sets --wm to a percentage", () => {
    const bad = [...sources("app"), ...sources("components")].flatMap((f) =>
      read(f)
        .split("\n")
        .flatMap((line, i) => (/["']--wm["'].*`[^`]*%`|--wm:\s*[\d.]+%/.test(line) ? [`${f}:${i + 1}: ${line.trim()}`] : [])),
    );
    expect(bad).toEqual([]);
  });
});
