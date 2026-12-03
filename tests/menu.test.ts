import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { beers, cocktails, food, formatPrice, softs, type Dish } from "@/lib/menu";

const root = join(__dirname, "..");

describe("formatPrice", () => {
  it("shows whole pounds bare", () => {
    expect(formatPrice(14)).toBe("14");
    expect(formatPrice(7)).toBe("7");
    expect(formatPrice(0)).toBe("0");
    expect(formatPrice(100)).toBe("100");
  });

  it("shows pence to two places", () => {
    expect(formatPrice(3.5)).toBe("3.50");
    expect(formatPrice(3.75)).toBe("3.75");
    expect(formatPrice(5.5)).toBe("5.50");
    expect(formatPrice(0.5)).toBe("0.50");
  });

  it("treats a float that is exactly whole as whole", () => {
    expect(formatPrice(14.0)).toBe("14");
  });
});

describe("menu data", () => {
  const groups: [string, Dish[]][] = [
    ...food.map((s): [string, Dish[]] => [`food:${s.id}`, s.items]),
    ["cocktails", cocktails],
    ["beers", beers],
    ["softs", softs],
  ];

  it.each(groups)("%s has dishes", (_label, items) => {
    expect(items.length).toBeGreaterThan(0);
  });

  it.each(groups)("%s: every dish has a name and a positive price or null", (_label, items) => {
    for (const d of items) {
      expect(typeof d.name, JSON.stringify(d)).toBe("string");
      expect(d.name.trim().length, JSON.stringify(d)).toBeGreaterThan(0);
      if (d.price !== null) {
        expect(typeof d.price, d.name).toBe("number");
        expect(Number.isFinite(d.price), d.name).toBe(true);
        expect(d.price, d.name).toBeGreaterThan(0);
      }
    }
  });

  it("drinks always have a price", () => {
    for (const d of [...cocktails, ...beers, ...softs]) expect(d.price, d.name).not.toBeNull();
  });

  it("food section ids are unique", () => {
    const ids = food.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("section ids match the anchor links on the menu page", () => {
    const page = readFileSync(join(root, "app/menu/page.tsx"), "utf8");
    const anchors = [...page.matchAll(/href="#([\w-]+)"/g)].map((m) => m[1]);
    expect(anchors).toEqual(["small", "large", "sides", "drinks", "wine"]);

    // Food sections render with id={sec.id}; drinks and wine are hard-coded sections.
    expect(food.map((s) => s.id)).toEqual(["small", "large", "sides"]);
    expect(page).toMatch(/id=\{sec\.id\}/);
    expect(page).toMatch(/<section[^>]*\bid="drinks"/);
    expect(page).toMatch(/<section[^>]*\bid="wine"/);

    // No food section id collides with a hard-coded section id.
    for (const id of ["drinks", "wine"]) expect(food.map((s) => s.id)).not.toContain(id);
  });
});
