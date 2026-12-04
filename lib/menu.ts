import cms from "./cms.json";
import snapshot from "./menu.snapshot.json";
import { wine } from "./wine";

/* The menus, from the Maginhawa Group's shared Sanity CMS (Studio: Menus ->
   Belly menus -> Food, Drinks). `npm run pull-cms` (scripts/pull-cms.mjs)
   fetches the two published menu documents into lib/menu.snapshot.json; this
   file turns that snapshot into the shapes app/menu/page.tsx uses.

   What stays in code: the photos, the wine list (lib/wine.ts; it is not in the
   CMS), and the allergen and service-charge note. */

export type Dish = {
  name: string;
  desc?: string;
  /** Price in pounds; null means a market price, "see the board". */
  price: number | null;
  tag?: "V" | "VG";
};

export type MenuSection = { id: string; title: string; items: Dish[] };

type CmsItem = { name: string; price?: string; description?: string; dietary?: string[] };
type CmsSection = { title: string; items: CmsItem[] };
type CmsMenu = { id: string; title: string; sections: CmsSection[] };

const MENUS = snapshot.menus as CmsMenu[];
const [FOOD_ID, DRINKS_ID] = cms.menus.ids;

/** Ids already on the page (the layout's <main id="main">, the "menu-h",
 *  "drinks-h" and "wine-h" headings and their sections, and the wine list's
 *  sections from lib/wine.ts), which a CMS heading
 *  must not take as its anchor or, with "-h", its heading id. */
export const FIXED_ANCHORS = ["drinks", "wine", "main", "menu", ...wine.map((s) => s.id)];

/** "Small plates" -> "small-plates": the section's link anchor on the page. */
export function anchor(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The Studio's marks as Belly prints them: its Vegan mark is (VG). */
function tagOf(dietary: string[] | undefined): Dish["tag"] {
  if (dietary?.includes("ve")) return "VG";
  if (dietary?.includes("v")) return "V";
  return undefined;
}

export function toDish(i: CmsItem): Dish {
  const tag = tagOf(i.dietary);
  return {
    name: i.name,
    ...(i.description ? { desc: i.description } : {}),
    price: i.price ? Number(i.price) : null,
    ...(tag ? { tag } : {}),
  };
}

/** A menu's sections, with an anchor each that is unique on the page. */
export function toSections(menu: CmsMenu, taken: string[] = FIXED_ANCHORS): MenuSection[] {
  const used = new Set(taken);
  return menu.sections.map((s) => {
    const base = anchor(s.title) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return { id, title: s.title, items: s.items.map(toDish) };
  });
}

function cmsMenu(id: string): CmsMenu {
  const m = MENUS.find((x) => x.id === id);
  if (!m) throw new Error(`lib/menu.ts: ${id} is not in lib/menu.snapshot.json. Run npm run pull-cms.`);
  return m;
}

/** Small plates, large plates, sides… as the food menu prints them. */
export const food: MenuSection[] = toSections(cmsMenu(FOOD_ID));

/** Cocktails first, then the shorter lists (beer, without alcohol…). Anchors
 *  are only for keys here: the page links to the drinks as a whole. */
export const drinks: MenuSection[] = toSections(cmsMenu(DRINKS_ID), [...FIXED_ANCHORS, ...food.map((s) => s.id)]);

/** "3.5" → "3.50", "14" → "14". Menus show whole pounds bare and pence to two places. */
export function formatPrice(price: number): string {
  return Number.isInteger(price) ? String(price) : price.toFixed(2);
}
