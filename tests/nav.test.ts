import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

// useHideOnScrollDown is a private hook inside a "use client" component and there is no React
// testing library, so (as in hero/intro/transition tests) these are contract tests over the source.
// The scroll handler itself is lifted out of Nav.tsx and run against a fake window, so the
// direction logic is exercised as written rather than through a copy.
const src = read("components/Nav.tsx");
const css = read("app/globals.css");

/** The text from `open` up to and including its matching close brace. */
function balanced(text: string, open: number): string {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return text.slice(open, i + 1);
  }
  throw new Error("unbalanced braces");
}

/** Source of the hook's useEffect callback body (between `useEffect(() => {` and its `}`). */
function effectBody(): string {
  const hook = src.indexOf("function useHideOnScrollDown(");
  expect(hook, "useHideOnScrollDown not found in Nav.tsx").toBeGreaterThan(-1);
  const at = src.indexOf("useEffect(() =>", hook);
  expect(at, "useEffect in useHideOnScrollDown").toBeGreaterThan(-1);
  return balanced(src, src.indexOf("{", at));
}

const THRESHOLD = Number(src.match(/const THRESHOLD = (\d+);/)?.[1]);

/**
 * Runs the hook's real effect against a fake window. Returns a driver that scrolls to y, and
 * reads the last value passed to setHidden (the hook's state) and whether a scroll listener is live.
 */
function mount(startY = 0) {
  const listeners = new Set<() => void>();
  const win = {
    scrollY: startY,
    addEventListener: (type: string, fn: () => void, opts?: AddEventListenerOptions) => {
      expect(type).toBe("scroll");
      expect(opts?.passive).toBe(true);
      listeners.add(fn);
    },
    removeEventListener: (_type: string, fn: () => void) => listeners.delete(fn),
  };
  const state = { hidden: false, calls: 0 };
  const setHidden = (v: boolean) => {
    state.hidden = v;
    state.calls++;
  };
  // The effect body is plain JS (no type annotations), so it can be evaluated as-is.
  const effect = new Function("window", "setHidden", "THRESHOLD", `return (() => ${effectBody()})();`);
  const cleanup = effect(win, setHidden, THRESHOLD) as () => void;
  return {
    state,
    get listening() {
      return listeners.size;
    },
    scroll(...ys: number[]) {
      for (const y of ys) {
        win.scrollY = y;
        for (const fn of listeners) fn();
      }
      return state.hidden;
    },
    unmount: cleanup,
  };
}

describe("nav hide on scroll down: source contract", () => {
  it("THRESHOLD is 6px", () => {
    expect(THRESHOLD).toBe(6);
  });

  it("re-runs on route change and wires data-hidden onto the header", () => {
    expect(src).toMatch(/\},\s*\[pathname\]\);/);
    expect(src).toMatch(/const hidden = useHideOnScrollDown\(pathname\)/);
    expect(src).toMatch(/<header className="nav" data-hidden=\{hidden\}>/);
  });
});

describe("nav hide on scroll down: behaviour", () => {
  it("starts shown and shows again on mount (route change resets it)", () => {
    const n = mount(1500); // e.g. a new route mounted while scrolled
    expect(n.state.calls).toBe(1);
    expect(n.state.hidden).toBe(false);
  });

  it("hides when scrolling down past 80px", () => {
    const n = mount();
    expect(n.scroll(50)).toBe(false);
    expect(n.scroll(200)).toBe(true);
    expect(n.scroll(400)).toBe(true);
  });

  it("shows again on any scroll up of at least THRESHOLD", () => {
    const n = mount();
    n.scroll(50, 600);
    expect(n.state.hidden).toBe(true);
    expect(n.scroll(600 - THRESHOLD)).toBe(false);
    expect(n.scroll(1000)).toBe(true);
  });

  it("always shows inside the top 80px, even scrolling down", () => {
    const n = mount();
    n.scroll(500);
    expect(n.state.hidden).toBe(true);
    for (const y of [79, 40, 10, 0, 30, 79]) expect(n.scroll(y), `y=${y}`).toBe(false);
    // 80 is the first y outside the zone (from the top, so the move is well past THRESHOLD).
    n.scroll(0);
    expect(n.scroll(80)).toBe(true);
  });

  it("ignores moves under THRESHOLD", () => {
    const n = mount();
    n.scroll(300);
    expect(n.state.hidden).toBe(true);
    expect(n.scroll(300 - (THRESHOLD - 1))).toBe(true); // 5px up: still hidden
    n.scroll(1000, 1000 - THRESHOLD);
    expect(n.state.hidden).toBe(false);
    expect(n.scroll(1000 - THRESHOLD + (THRESHOLD - 1))).toBe(false); // 5px down: still shown
  });

  it("does not move the baseline on ignored moves, so slow scrolls add up", () => {
    const n = mount();
    n.scroll(300, 200); // shown, baseline 200
    expect(n.state.hidden).toBe(false);
    // 2px steps down: each under THRESHOLD, but the third is 6px from the baseline.
    expect(n.scroll(202)).toBe(false);
    expect(n.scroll(204)).toBe(false);
    expect(n.scroll(206)).toBe(true);
    // And the same slowly upwards.
    expect(n.scroll(203, 201)).toBe(true);
    expect(n.scroll(200)).toBe(false);
  });

  it("treats negative (overscroll) y as the top", () => {
    const n = mount();
    n.scroll(500);
    expect(n.scroll(-40)).toBe(false);
    // The baseline is clamped to 0, so coming back from a bounce at the top is a plain scroll down.
    expect(n.scroll(-10, 0, 120)).toBe(true);
  });

  it("measures from the start position on the first scroll", () => {
    const n = mount(500);
    expect(n.scroll(503)).toBe(false); // 3px from 500: ignored
    expect(n.scroll(506)).toBe(true);
  });

  it("removes its scroll listener on cleanup", () => {
    const n = mount();
    expect(n.listening).toBe(1);
    n.unmount();
    expect(n.listening).toBe(0);
  });
});

describe("nav CSS", () => {
  /** The first `.nav { ... }` rule at the top level of globals.css. */
  const navRule = (() => {
    const at = css.search(/^\.nav \{/m);
    expect(at, ".nav { ... } in globals.css").toBeGreaterThan(-1);
    return balanced(css, css.indexOf("{", at));
  })();

  it("has no background or backdrop-filter on any .nav rule", () => {
    expect(css).not.toMatch(/\.nav[^{]*\{[^}]*backdrop-filter/);
    expect(navRule).not.toMatch(/background/);
  });

  /** The first top-level rule for `selector`, e.g. ".nav__links". */
  const ruleFor = (selector: string) => {
    const at = css.search(new RegExp("^" + selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\{", "m"));
    expect(at, `${selector} { ... } in globals.css`).toBeGreaterThan(-1);
    return balanced(css, css.indexOf("{", at));
  };

  it("keeps .nav out of stacking contexts, so the links' blend sees the page", () => {
    expect(navRule).not.toMatch(/position|transform|translate|z-index|opacity|mix-blend-mode|filter|isolation/);
  });

  it("blends only the links: white text in difference mode", () => {
    const links = ruleFor(".nav__links");
    expect(links).toMatch(/mix-blend-mode:\s*difference/);
    expect(links).toMatch(/color:\s*#fff\b/);
  });

  it("keeps the logo red: no blend or filter on it", () => {
    expect(css).not.toMatch(/\.nav__logo[^{,]*\{[^}]*(mix-blend-mode|filter)/);
  });

  it("tucks the logo, links and Book tag away only when hidden and not keyboard-focused", () => {
    expect(css).toMatch(
      /\.nav\[data-hidden="true"\]:not\(:has\(:focus-visible\)\) :is\(\.nav__logo, \.nav__links, \.nav__book\)\s*\{\s*translate:\s*0 -100%;?\s*\}/,
    );
  });

  it("marks the current page with the underline, not red", () => {
    expect(css).toMatch(/\.nav a\[aria-current(?:="page")?\]\.hover-line::after\s*\{\s*transform:\s*scaleX\(1\)/);
    expect(css).not.toMatch(/\.nav[^{]*aria-current[^{]*\{[^}]*var\(--red\)/);
  });

  it("falls back to normal blending in forced colours", () => {
    expect(css).toMatch(/@media \(forced-colors: active\) \{ \.nav__links \{[^}]*mix-blend-mode:\s*normal/);
  });
});
