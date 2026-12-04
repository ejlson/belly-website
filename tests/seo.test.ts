import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { companyLine, footerLegal } from "@/lib/footer";
import { posts } from "@/lib/journal";
import { expandDays, origin, parseTimes, restaurantJsonLd, sitemapUrls, staticRoutes } from "@/lib/seo";
import { site } from "@/lib/site";

const appDir = join(__dirname, "..", "app");
const pageFile = (route: string) => join(appDir, ...route.split("/").filter(Boolean), "page.tsx");

describe("sitemap", () => {
  it("lists every static route, and each has a page", () => {
    for (const r of staticRoutes) expect(existsSync(pageFile(r)), r).toBe(true);
  });

  it("has one URL per page and per journal post, all absolute with a trailing slash", () => {
    const urls = sitemapUrls().map((u) => u.url);
    expect(urls).toHaveLength(staticRoutes.length + posts.length);
    expect(new Set(urls).size).toBe(urls.length);
    for (const u of urls) {
      expect(u.startsWith(origin + "/"), u).toBe(true);
      expect(u.endsWith("/"), u).toBe(true);
    }
  });

  it("includes the privacy page", () => {
    expect(sitemapUrls().map((u) => u.url)).toContain(`${origin}/privacy/`);
  });
});

describe("hours parsing", () => {
  it("expands day ranges", () => {
    expect(expandDays("Wed – Fri")).toEqual(["Wednesday", "Thursday", "Friday"]);
    expect(expandDays("Sat")).toEqual(["Saturday"]);
    expect(expandDays("Mon - Tue")).toEqual(["Monday", "Tuesday"]);
  });

  it("rejects unknown days", () => {
    expect(() => expandDays("Funday")).toThrow();
  });

  it("reads times and treats Closed as no hours", () => {
    expect(parseTimes("17:00 — 23:00")).toEqual(["17:00", "23:00"]);
    expect(parseTimes("Closed")).toBeNull();
  });
});

describe("Restaurant JSON-LD", () => {
  const ld = restaurantJsonLd("/cms/share.jpg");

  it("carries the address, phone and booking link from site.ts", () => {
    expect(ld["@type"]).toBe("Restaurant");
    expect(ld.address.postalCode).toBe(site.address.postcode);
    expect(ld.telephone).toBe("+44 20 7424 9671");
    expect(ld.acceptsReservations).toBe(site.booking);
    expect(ld.image).toBe(`${origin}/cms/share.jpg`);
  });

  it("has opening hours for the open days only", () => {
    const days = ld.openingHoursSpecification.flatMap((s) => s.dayOfWeek);
    expect(days).toEqual(["Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
  });
});

describe("footer legal line", () => {
  it("links to the privacy page", () => {
    expect(footerLegal.map((l) => l.href)).toContain("/privacy/");
  });

  it("stays hidden until every company detail is filled in", () => {
    expect(companyLine({ name: "Belly Ltd", number: "", registeredOffice: "x" })).toBeNull();
    expect(companyLine({ name: "Belly Ltd", number: "123", registeredOffice: "1 Road, London" })).toBe(
      "Belly Ltd · Registered in England and Wales, no. 123 · Registered office: 1 Road, London",
    );
  });
});
