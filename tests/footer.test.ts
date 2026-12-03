import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { footerPages, telHref } from "@/lib/footer";
import { site } from "@/lib/site";

const appDir = join(__dirname, "..", "app");

/** "/menu/#wine" → { route: "/menu/", hash: "wine" }. */
function split(href: string) {
  const [route, hash] = href.split("#");
  return { route, hash };
}

/** The app/ page file a route resolves to: "/" → app/page.tsx, "/menu/" → app/menu/page.tsx. */
const pageFile = (route: string) => join(appDir, ...route.split("/").filter(Boolean), "page.tsx");

/** Literal id="…" attributes in a page source. */
const literalIds = (src: string) => new Set([...src.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

describe("footer page links", () => {
  it("lists Home, Menu, Wine, Story, Press, Gallery, Journal in order", () => {
    expect(footerPages.map((p) => p.label)).toEqual(["Home", "Menu", "Wine", "Story", "Press", "Gallery", "Journal"]);
  });

  it("has unique hrefs (they are React keys)", () => {
    const hrefs = footerPages.map((p) => p.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it.each(footerPages.map((p) => [p.label, p.href]))("%s → %s is root-relative with a trailing slash", (_l, href) => {
    const { route } = split(href);
    expect(route.startsWith("/"), href).toBe(true);
    // next.config.mjs sets trailingSlash: true; static export serves /menu/ not /menu.
    expect(route.endsWith("/"), href).toBe(true);
  });

  it.each(footerPages.map((p) => [p.label, p.href]))("%s → %s points at a page under app/", (_l, href) => {
    const file = pageFile(split(href).route);
    expect(existsSync(file), `missing ${file}`).toBe(true);
  });

  it.each(footerPages.filter((p) => p.href.includes("#")).map((p) => [p.label, p.href]))(
    "%s → %s targets an id on that page",
    (_l, href) => {
      const { route, hash } = split(href);
      expect(hash).toBeTruthy();
      const ids = literalIds(readFileSync(pageFile(route), "utf8"));
      expect(ids.has(hash), `no id="${hash}" in ${pageFile(route)}`).toBe(true);
    },
  );

  it("hash targets are the expected ones", () => {
    expect(footerPages.filter((p) => p.href.includes("#")).map((p) => p.href)).toEqual(["/menu/#wine", "/story/#press"]);
  });
});

describe("telHref", () => {
  it("turns site.phone into an E.164 tel: link", () => {
    expect(site.phone).toBe("020 7424 9671");
    expect(telHref(site.phone)).toBe("tel:+442074249671");
  });

  it("drops only the leading trunk 0", () => {
    expect(telHref("07700 900 100")).toBe("tel:+447700900100");
    expect(telHref("020 7000 0000")).toBe("tel:+442070000000");
  });

  it("strips every kind of whitespace", () => {
    expect(telHref(" 020\t7424  9671 ")).toBe("tel:+442074249671");
  });

  it("produces only digits after +44", () => {
    expect(telHref(site.phone)).toMatch(/^tel:\+44\d{10}$/);
  });
});

describe("Footer component wiring", () => {
  const src = readFileSync(join(__dirname, "..", "components", "Footer.tsx"), "utf8");

  it("uses the shared pages list and tel helper rather than local copies", () => {
    expect(src).toMatch(/from\s*["']@\/lib\/footer["']/);
    expect(src).toMatch(/telHref\(site\.phone\)/);
    expect(src).not.toMatch(/const pages\s*=/);
  });
});
