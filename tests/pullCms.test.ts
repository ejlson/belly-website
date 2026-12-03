import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import cms from "@/lib/cms.json";
import snapshot from "@/lib/menu.snapshot.json";

/* scripts/pull-cms.mjs has no type declarations; these are the shapes this file relies on. */
type Item = { name?: unknown; price?: unknown; description?: unknown; dietary?: unknown; hide?: unknown };
type Section = { title?: unknown; items?: Item[] };
type RawMenu = { id?: string; restaurant?: unknown; title?: unknown; sections?: Section[] };
type PullCms = {
  checkMenu: (m: unknown) => void;
  shapeMenu: (m: unknown) => { id: string; title: string; sections: { title: string; items: Record<string, unknown>[] }[] };
};

// A non-literal specifier keeps tsc from resolving the untyped .mjs; vitest resolves it at run time.
const SCRIPT = "../scripts/pull-cms.mjs";
let checkMenu: PullCms["checkMenu"];
let shapeMenu: PullCms["shapeMenu"];
const fetchSpy = vi.fn(() => Promise.reject(new Error("pull-cms touched the network on import")));

beforeAll(async () => {
  vi.stubGlobal("fetch", fetchSpy);
  ({ checkMenu, shapeMenu } = (await import(/* @vite-ignore */ SCRIPT)) as PullCms);
});

afterEach(() => {
  expect(fetchSpy).not.toHaveBeenCalled();
});

function menu(over: Partial<RawMenu> = {}): RawMenu {
  return {
    id: "menu-belly-food",
    restaurant: "belly",
    title: " Food ",
    sections: [{ title: "Small plates", items: [{ name: "Almonds", price: "3.5", dietary: ["ve"] }] }],
    ...over,
  };
}
const withItem = (item: Item): RawMenu => menu({ sections: [{ title: "Small plates", items: [item] }] });

describe("importing scripts/pull-cms.mjs", () => {
  it("exports checkMenu and shapeMenu without pulling", () => {
    expect(typeof checkMenu).toBe("function");
    expect(typeof shapeMenu).toBe("function");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("checkMenu", () => {
  it("accepts a well formed Belly menu", () => {
    expect(() => checkMenu(menu())).not.toThrow();
  });

  it("rejects another restaurant's menu, or one with no restaurant", () => {
    expect(() => checkMenu(menu({ restaurant: "bintang" }))).toThrow(/belongs to "bintang", not belly/);
    expect(() => checkMenu(menu({ restaurant: undefined }))).toThrow(/not belly/);
    expect(() => checkMenu(undefined)).toThrow(/not belly/);
  });

  it.each(["7 / 55", "£8", "8.555", "1000", "8.", ".5", "abc", " 8", "8 "])("rejects price %j", (price) => {
    expect(() => checkMenu(withItem({ name: "Wine", price }))).toThrow(/has price/);
  });

  it("rejects a price that is not a string", () => {
    expect(() => checkMenu(withItem({ name: "Wine", price: 8 }))).toThrow(/has price/);
  });

  it.each(["0", "7", "12.5", "3.50", "999.99"])("accepts price %j", (price) => {
    expect(() => checkMenu(withItem({ name: "Wine", price }))).not.toThrow();
  });

  it("allows an empty or missing price (market price)", () => {
    expect(() => checkMenu(withItem({ name: "Scallop" }))).not.toThrow();
    expect(() => checkMenu(withItem({ name: "Scallop", price: "" }))).not.toThrow();
    expect(() => checkMenu(withItem({ name: "Scallop", price: null }))).not.toThrow();
  });

  it("allows V and VG marks, or none", () => {
    for (const dietary of [["v"], ["ve"], ["v", "ve"], [], null, undefined]) {
      expect(() => checkMenu(withItem({ name: "Rice", price: "3", dietary })), JSON.stringify(dietary)).not.toThrow();
    }
  });

  it.each([[["gf"]], [["v", "gf"]], [["V"]], [["vg"]], ["v"]])("rejects marks %j", (dietary) => {
    expect(() => checkMenu(withItem({ name: "Rice", price: "3", dietary }))).toThrow(/V and VG only/);
  });

  it("rejects a section with no heading", () => {
    for (const title of [undefined, "", "   ", 3]) {
      expect(() => checkMenu(menu({ sections: [{ title, items: [{ name: "a", price: "1" }] }] })), String(title)).toThrow(
        /has no heading/,
      );
    }
  });

  it("rejects a dish with no name", () => {
    for (const name of [undefined, "", "  ", 4]) {
      expect(() => checkMenu(withItem({ name, price: "1" })), String(name)).toThrow(/has no name/);
    }
  });

  it("rejects a menu with no sections, or a section with no dish list", () => {
    expect(() => checkMenu(menu({ sections: [] }))).toThrow(/has no sections/);
    expect(() => checkMenu(menu({ sections: undefined }))).toThrow(/has no sections/);
    expect(() => checkMenu(menu({ sections: [{ title: "Sides" }] }))).toThrow(/has no dishes/);
  });

  it("rejects a description that is not text, and a hide that is not true/false", () => {
    expect(() => checkMenu(withItem({ name: "a", price: "1", description: 5 }))).toThrow(/description is not text/);
    expect(() => checkMenu(withItem({ name: "a", price: "1", hide: "yes" }))).toThrow(/hide is not true\/false/);
  });

  it("rejects a menu where every dish is hidden", () => {
    const m = menu({
      sections: [
        { title: "Small plates", items: [{ name: "a", price: "1", hide: true }] },
        { title: "Sides", items: [{ name: "b", price: "2", hide: true }] },
      ],
    });
    expect(() => checkMenu(m)).toThrow(/every dish is hidden/);
  });

  it("rejects a menu whose only sections are empty", () => {
    expect(() => checkMenu(menu({ sections: [{ title: "Sides", items: [] }] }))).toThrow(/every dish is hidden/);
  });

  it("names the menu, section and dish in its error", () => {
    expect(() => checkMenu(withItem({ name: "Wine", price: "£8" }))).toThrow(
      'pull-cms: menu "menu-belly-food", section 1 ("Small plates"), dish 1 ("Wine") has price "£8"',
    );
  });
});

describe("shapeMenu", () => {
  it("checks first", () => {
    expect(() => shapeMenu(menu({ restaurant: "bunso" }))).toThrow(/not belly/);
    expect(() => shapeMenu(withItem({ name: "Wine", price: "7 / 55" }))).toThrow(/has price/);
  });

  it("drops hidden dishes and the sections they leave empty", () => {
    const out = shapeMenu(
      menu({
        sections: [
          { title: "Small plates", items: [{ name: "a", price: "1" }, { name: "gone", price: "2", hide: true }] },
          { title: "Specials", items: [{ name: "gone too", price: "9", hide: true }] },
          { title: "Empty", items: [] },
          { title: "Sides", items: [{ name: "b", price: "3", hide: false }] },
        ],
      }),
    );
    expect(out.sections.map((s) => s.title)).toEqual(["Small plates", "Sides"]);
    expect(out.sections[0].items.map((i) => i.name)).toEqual(["a"]);
    expect(out.sections[1].items.map((i) => i.name)).toEqual(["b"]);
  });

  it("trims text, keeps only fields that are set, and drops restaurant and hide", () => {
    const out = shapeMenu(
      menu({
        sections: [
          {
            title: "  Small plates ",
            items: [
              { name: " Almonds ", price: "3.5", dietary: ["ve"], description: "  Roasted  ", hide: false },
              { name: "Scallop", price: "", description: "   ", dietary: [] },
              { name: "Bread", price: null, description: null, dietary: null },
            ],
          },
        ],
      }),
    );
    expect(out).toEqual({
      id: "menu-belly-food",
      title: "Food",
      sections: [
        {
          title: "Small plates",
          items: [
            { name: "Almonds", price: "3.5", description: "Roasted", dietary: ["ve"] },
            { name: "Scallop" },
            { name: "Bread" },
          ],
        },
      ],
    });
  });

  it("does not share the dietary array with its input", () => {
    const dietary = ["v"];
    const out = shapeMenu(withItem({ name: "Rice", price: "3", dietary }));
    dietary.push("ve");
    expect(out.sections[0].items[0].dietary).toEqual(["v"]);
  });
});

describe("lib/menu.snapshot.json", () => {
  it("holds the menus cms.menus.ids names, in that order", () => {
    expect(snapshot.menus.map((m) => m.id)).toEqual(cms.menus.ids);
  });

  it.each(snapshot.menus.map((m): [string, (typeof snapshot.menus)[number]] => [m.id, m]))(
    "%s round-trips through shapeMenu unchanged",
    (_id, m) => {
      expect(shapeMenu({ ...m, restaurant: cms.site })).toEqual(m);
    },
  );
});
