import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { photo } from "@/lib/photos";
import { film, img } from "@/lib/site";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// HeroSentence is a "use client" component with no exports besides the default, and there is no
// React testing library, so these are contract tests over its source (as in intro/transition tests).
const src = read("components/HeroSentence.tsx");
const css = read("app/globals.css");

/** The LINES array literal, parsed as JSON (it is an array of double-quoted strings). */
function lines(): string[] {
  const m = src.match(/const LINES\s*=\s*(\[[^\]]*\]);/);
  expect(m, "const LINES = [...] not found in HeroSentence.tsx").not.toBeNull();
  return JSON.parse(m![1]) as string[];
}

/** The split regex used by italics(), taken from the source so the test follows the component. */
function splitter(): RegExp {
  const m = src.match(/line\.split\((\/.+?\/[a-z]*)\)/);
  expect(m, "line.split(/.../) not found in italics()").not.toBeNull();
  const body = m![1];
  const last = body.lastIndexOf("/");
  return new RegExp(body.slice(1, last), body.slice(last + 1));
}

/** Mirror of italics(): segments with an italic flag, as the component would render them. */
function segments(line: string) {
  return line
    .split(splitter())
    .map((part) => (part.startsWith("*") ? { text: part.slice(1, -1), em: true } : { text: part, em: false }));
}

/** Mirror of PLAIN, after checking the source still derives it this way. */
function plain(ls: string[]): string {
  expect(src).toMatch(/const PLAIN\s*=\s*LINES\.join\(" "\)\.replace\(\/\\\*\/g,\s*""\)/);
  return ls.join(" ").replace(/\*/g, "");
}

describe("hero sentence: lines and italics", () => {
  const ls = lines();

  it("has the three lines of the sentence", () => {
    expect(ls).toEqual(["*Bistro* cooking", "and *Filipino* food", "on *Kentish Town* Road"]);
  });

  it("every line has balanced asterisks and at least one italic run", () => {
    for (const l of ls) {
      expect((l.match(/\*/g) ?? []).length % 2, l).toBe(0);
      expect(segments(l).some((s) => s.em), l).toBe(true);
    }
  });

  it("splits a leading italic word", () => {
    expect(segments("*Bistro* cooking").filter((s) => s.text)).toEqual([
      { text: "Bistro", em: true },
      { text: " cooking", em: false },
    ]);
  });

  it("splits an italic word mid-line, keeping the surrounding spaces in the plain parts", () => {
    expect(segments("and *Filipino* food")).toEqual([
      { text: "and ", em: false },
      { text: "Filipino", em: true },
      { text: " food", em: false },
    ]);
  });

  it("keeps a multi-word italic run together", () => {
    expect(segments("on *Kentish Town* Road")).toEqual([
      { text: "on ", em: false },
      { text: "Kentish Town", em: true },
      { text: " Road", em: false },
    ]);
  });

  it("handles several italic runs, and a line with none", () => {
    expect(segments("*a* b *c d*").filter((s) => s.text)).toEqual([
      { text: "a", em: true },
      { text: " b ", em: false },
      { text: "c d", em: true },
    ]);
    expect(segments("no italics here")).toEqual([{ text: "no italics here", em: false }]);
  });

  it("rendered text, joined, matches the line minus its asterisks", () => {
    for (const l of ls) expect(segments(l).map((s) => s.text).join("")).toBe(l.replace(/\*/g, ""));
  });

  it("no rendered segment keeps an asterisk", () => {
    for (const l of ls) for (const s of segments(l)) expect(s.text, l).not.toContain("*");
  });

  it("the screen-reader copy reads as one plain sentence", () => {
    const p = plain(ls);
    expect(p).toBe("Bistro cooking and Filipino food on Kentish Town Road");
    expect(p).not.toContain("*");
    expect(p).not.toMatch(/\s{2,}/);
  });
});

describe("hero sentence: markup contract", () => {
  it("is a client module", () => {
    expect(src).toMatch(/^\s*["']use client["']/);
  });

  it("the h1 carries the sr-only PLAIN copy and the visual lines are aria-hidden", () => {
    expect(src).toMatch(/<h1 id="hero-h"[^>]*>\s*<span className="sr-only">\{PLAIN\}<\/span>/);
    expect(src).toMatch(/className="hero__line" aria-hidden="true"/);
    expect(src).toMatch(/<section[^>]*aria-labelledby="hero-h"/);
    expect(css).toMatch(/^\.sr-only\s*\{/m);
  });

  it("uses the film and poster from @/lib/site", () => {
    expect(src).toMatch(/import\s*\{[^}]*\bfilm\b[^}]*\bimg\b[^}]*\}\s*from\s*["']@\/lib\/site["']/);
    expect(src).toMatch(/src=\{film\}/);
    expect(src).toMatch(/poster=\{img\.poster\}/);
    // tests/assets.test.ts checks every img.* and film exist under public/; make sure these are among them.
    expect(film).toBeTruthy();
    expect(img.poster).toBeTruthy();
  });

  it("autoplay video is muted, looped and inline", () => {
    for (const attr of ["autoPlay", "muted", "loop", "playsInline"]) expect(src).toMatch(new RegExp(`\\n\\s*${attr}\\n`));
  });

  it("every hero__* class it uses is styled in app/globals.css", () => {
    const used = [...new Set([...src.matchAll(/className="(hero[\w-]*)/g)].map((m) => m[1]))];
    expect(used.sort()).toEqual(["hero", "hero__film", "hero__h", "hero__ink", "hero__line", "hero__mark", "hero__meta"]);
    for (const c of used) expect(css, `.${c}`).toMatch(new RegExp(`\\.${c}\\s*\\{`));
  });

  it("the small-screen block restyles the film and meta", () => {
    const small = css.slice(css.indexOf("@media (max-width: 900px)"));
    expect(small).toMatch(/\.hero__film\s*\{/);
    expect(small).toMatch(/\.hero__meta\s*\{/);
  });
});

// HeroPair replaced HeroSentence on the home page; same contract-over-source approach.
const pair = read("components/HeroPair.tsx");

/** All CSS rules (selector + body) whose selector mentions `needle`. */
function rulesFor(needle: string): string[] {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].includes(needle)).map((m) => `${m[1].trim()} {${m[2]}}`);
}

describe("hero pair: markup contract", () => {
  it("is a client module", () => {
    expect(pair).toMatch(/^\s*["']use client["']/);
  });

  it("shows photo.heroLeft then photo.heroRight from @/lib/photos, and site.address from @/lib/site", () => {
    expect(pair).toMatch(/import\s*\{[^}]*\bphoto\b[^}]*\}\s*from\s*["']@\/lib\/photos["']/);
    expect(pair).toMatch(/import\s*\{[^}]*\bsite\b[^}]*\}\s*from\s*["']@\/lib\/site["']/);
    expect(pair.indexOf("photo.heroLeft")).toBeGreaterThan(-1);
    expect(pair.indexOf("photo.heroLeft")).toBeLessThan(pair.indexOf("photo.heroRight")); // left, then right
    for (const k of ["line1", "city", "postcode"]) expect(pair).toMatch(new RegExp(`\\{site\\.address\\.${k}\\}`));
  });

  it("every photo has non-empty alt text and keeps the editor's hotspot in view", () => {
    for (const p of [photo.heroLeft, photo.heroRight]) expect(p.alt.trim()).not.toBe("");
    expect(pair).toMatch(/alt=\{p\.alt\}/);
    expect(pair).toMatch(/objectPosition:\s*p\.focus/);
  });

  it("has one h1, sr-only, referenced by the section's aria-labelledby", () => {
    expect(pair.match(/<h1\b/g)).toHaveLength(1);
    const h1 = pair.match(/<h1 id="([\w-]+)" className="sr-only">/);
    expect(h1, "<h1 id=... className=\"sr-only\"> not found").not.toBeNull();
    expect(pair).toMatch(new RegExp(`<section[^>]*aria-labelledby="${h1![1]}"`));
    expect(pair.match(new RegExp(`id="${h1![1]}"`, "g"))).toHaveLength(1);
    expect(css).toMatch(/^\.sr-only\s*\{/m);
  });

  it("the red ( . ) sits alone bottom right (aria-hidden), and the meta line has Michelin Selected 2026", () => {
    expect(pair).toMatch(/className="hpair__mark"\s+aria-hidden="true"[^>]*>\s*\( \. \)\s*<\/motion\.span>/);
    // Its own element, not inside the bottom-left meta line.
    const meta = pair.slice(pair.indexOf('className="hpair__meta'), pair.indexOf("</motion.p>"));
    expect(meta).not.toContain("hpair__mark");
    const mark = rulesFor(".hpair__mark").join("\n");
    expect(mark).toMatch(/position:\s*absolute/);
    expect(mark).toMatch(/right:\s*var\(--gutter\)/);
    expect(meta.match(/className="hpair__chip"/g)).toHaveLength(2);
    expect(meta).toContain("Michelin Selected 2026");
    expect(rulesFor(".hpair__chip").join("\n")).toMatch(/background:\s*var\(--red\)/);
    expect(rulesFor(".hpair__mark").join("\n")).toMatch(/color:\s*var\(--red\)/);
    expect(pair).toMatch(/className="hpair__dim" aria-hidden="true"/);
  });

  it("every hpair* class it uses is styled in app/globals.css", () => {
    const used = [...new Set([...pair.matchAll(/className="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter((c) => c.startsWith("hpair")))];
    expect(used.sort()).toEqual(["hpair", "hpair__chip", "hpair__dim", "hpair__mark", "hpair__meta", "hpair__photo", "hpair__photos"]);
    for (const c of used) expect(css, `.${c}`).toMatch(new RegExp(`\\.${c}(?![\\w-])[^{]*\\{`));
  });

  it("the small-screen block shows one photo and stacks the chips", () => {
    const small = css.slice(css.indexOf("@media (max-width: 760px)"));
    expect(small).toMatch(/\.hpair__photo \+ \.hpair__photo[^{]*\{\s*display:\s*none/);
    expect(small).toMatch(/\.hpair__meta[^{]*\{[^}]*flex-direction:\s*column/);
  });
});

describe("hero pair: nav-over-hero flag", () => {
  const effect = pair.slice(pair.indexOf("data-nav-over-hero") - 400, pair.indexOf("const shown"));

  it("toggles data-nav-over-hero on <html> from the hero's bottom edge", () => {
    expect(pair).toMatch(/document\.documentElement/);
    expect(pair).toMatch(/toggleAttribute\("data-nav-over-hero",\s*[^)]*getBoundingClientRect\(\)\.bottom\s*>\s*36\)/);
    expect(pair).toMatch(/<section ref=\{section\}/);
  });

  it("listens to scroll (passive) and resize, and checks once on mount", () => {
    expect(effect).toMatch(/\n\s*update\(\);/);
    expect(effect).toMatch(/addEventListener\("scroll", update, \{ passive: true \}\)/);
    expect(effect).toMatch(/addEventListener\("resize", update\)/);
  });

  it("cleanup removes both listeners and the attribute", () => {
    const cleanup = effect.slice(effect.indexOf("return () =>"));
    expect(cleanup).toMatch(/removeEventListener\("scroll", update\)/);
    expect(cleanup).toMatch(/removeEventListener\("resize", update\)/);
    expect(cleanup).toMatch(/removeAttribute\("data-nav-over-hero"\)/);
    // every listener added in the effect is removed in its cleanup
    const added = [...effect.matchAll(/addEventListener\("(\w+)"/g)].map((m) => m[1]).sort();
    const removed = [...cleanup.matchAll(/removeEventListener\("(\w+)"/g)].map((m) => m[1]).sort();
    expect(removed).toEqual(added);
  });

  it("the effect runs once (empty deps), so listeners are not re-added each render", () => {
    expect(effect).toMatch(/\}, \[\]\);/);
  });

  it("globals.css turns the nav links plain white under the flag, and only resizes the logo", () => {
    const flagged = rulesFor("data-nav-over-hero");
    expect(flagged.length).toBeGreaterThan(0);
    const links = flagged.find((r) => /^html\[data-nav-over-hero\]\s+\.nav__links\s*\{/.test(r));
    expect(links, "html[data-nav-over-hero] .nav__links rule").toBeDefined();
    expect(links).toMatch(/mix-blend-mode:\s*normal/);
    expect(links).toMatch(/color:\s*#fff\b/);
    // The logo grows over the hero but stays red: no colour, filter or blend on it under the flag.
    const logo = flagged.filter((r) => /nav__logo/.test(r));
    expect(logo.some((r) => /\.nav__logo \.wordmark\s*\{[^}]*--wm:\s*var\(--lw\)/.test(r))).toBe(true);
    for (const r of logo) expect(r, r).not.toMatch(/(^|[;{\s])(color|filter|mix-blend-mode|opacity)\s*:/);
  });

  it("the bigger hero logo is sized for phones too, and eases back when the flag goes", () => {
    const small = css.slice(css.indexOf("html[data-nav-over-hero] .nav__logo .wordmark"));
    expect(small).toMatch(/@media \(max-width: 600px\)\s*\{\s*html\[data-nav-over-hero\] \.nav__logo\s*\{\s*--lw:/);
    expect(css).toMatch(/\.nav__logo \.wordmark\s*\{[^}]*transition:[^}]*--wm\b/);
    // --wm only eases if it is registered as a length.
    expect(css).toMatch(/@property --wm\s*\{[^}]*syntax:\s*"<length>"/);
  });

  it("the default (unflagged) nav links keep the difference blend", () => {
    const base = css.match(/^\.nav__links\s*\{[^}]*\}/m);
    expect(base).not.toBeNull();
    expect(base![0]).toMatch(/mix-blend-mode:\s*difference/);
  });
});

describe("home page hero", () => {
  const page = read("app/page.tsx");

  it("renders HeroPair, not HeroSentence or the old masthead and film", () => {
    expect(page).toMatch(/import HeroPair from ["']@\/components\/HeroPair["']/);
    expect(page.match(/<HeroPair\s*\/>/g)).toHaveLength(1);
    expect(page).not.toMatch(/HeroSentence/);
    expect(page).not.toMatch(/LogoRise|HeroFilm/);
  });

  it("has exactly one h1, which comes from HeroPair", () => {
    expect(page).not.toMatch(/<h1\b/);
    expect(pair.match(/<h1\b/g)).toHaveLength(1);
  });
});
