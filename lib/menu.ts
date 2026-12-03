/** Transcribed from the food menu image (6.11.26) and the drinks PDF (29.04.26) on bellylondon.com. */

export type Dish = {
  name: string;
  desc?: string;
  /** Price in pounds; null means "see the board". */
  price: number | null;
  tag?: "V" | "VG";
};

export type MenuSection = { id: string; title: string; image?: { src: string; alt: string; caption: string }; items: Dish[] };

export const food: MenuSection[] = [
  {
    id: "small",
    title: "Small plates",
    image: { src: "/img/scallops.jpg", alt: "Scallops on the shell", caption: "Scallops on the grill" },
    items: [
      { name: "‘Adobo’ Roasted Almonds", price: 3.5, tag: "VG" },
      { name: "Sourdough Bread and Butter", price: 4.5, tag: "V" },
      { name: "Inihaw Offal Skewer", desc: "Chicken heart & liver, red onion glaze, peanut crumb, chicharon", price: 7 },
      { name: "Ikijime Trout Kinilaw", desc: "Coconut milk, cane vinegar, seasonal citrus, shiso leaf", price: 13 },
      { name: "Steak Tartare, Potato Rosti", desc: "Wagyu rump, mint, chilli, patis, quince. Add 5g of Oscietra caviar for £10", price: 14 },
      { name: "Smoked Aubergine, Bagoong", desc: "Okra, French beans, courgette, pine nuts, pickled ginger", price: 10 },
      { name: "Chargrilled Scallop ‘Bicol Express’", desc: "Coconut cream, chilli, annatto, chive. Market price, see the board", price: null },
      { name: "Tempura Cod Pandesal", desc: "American cheese, ikura tartar. When it’s gone, it’s gone", price: 17 },
    ],
  },
  {
    id: "large",
    title: "Large plates",
    image: { src: "/img/caldereta.jpg", alt: "Seafood caldereta with clams, mussels and squid", caption: "Seafood ‘Caldereta’" },
    items: [
      { name: "Woodland Mushroom ‘Arroz Caldo’", desc: "Soy-cured egg yolk, king oyster, pickled chanterelle, cep XO", price: 24, tag: "V" },
      { name: "Braised Cabbage ‘Toyomansi’", desc: "Pickled cabbage, preserved lemon, soy, confit garlic, pear", price: 18, tag: "VG" },
      { name: "Seafood ‘Caldereta’", desc: "Clams, mussels, squid, prawn head emulsion", price: 33 },
      { name: "Oak Smoked ‘Tinola’ Herb Chicken", desc: "Wood-fired half chicken, ginger, capers, coriander", price: 29 },
      { name: "Wagyu Bistek", desc: "Soy, beef jus, braised onion, lemon. Cuts on the board", price: null },
      { name: "Fish of the Day", desc: "‘Tinapa’ style, sauce Americaine, tomato and strawberry XO, calamansi vinegar. On the board", price: null },
    ],
  },
  {
    id: "sides",
    title: "Sides",
    items: [
      { name: "Kale & Brussel Sprout ‘Laing’", desc: "Coconut cream, cashew nut, dilis", price: 9 },
      { name: "Beef Fat Fries", desc: "Sriracha, mint sauce", price: 6 },
      { name: "Charred Cucumber Salad", desc: "Seaweed relish, pickled kohlrabi", price: 7, tag: "V" },
      { name: "Fragrant Jasmine Rice", price: 3.75, tag: "VG" },
    ],
  },
];

export const cocktails: Dish[] = [
  { name: "Thai Basil & Lemongrass Gimlet", desc: "Chase GB gin, lime, patis fish sauce", price: 12 },
  { name: "Tita’s Spiked Atchara", desc: "Ojo de Dios mezcal, raw papaya & carrot pickle juice, bird’s eye chilli", price: 13 },
  { name: "Tamarind & Pineapple Margarita", desc: "Tapatio Blanco tequila, amontillado sherry, smoked paprika", price: 13 },
  { name: "Pandan Negroni", desc: "Chase GB gin, Campari, sweet vermouth, pandan", price: 11 },
  { name: "Melon Sour", desc: "Ketel One vodka, Midori, honeydew, lime, egg white", price: 12 },
  { name: "Coconut Espresso Martini", desc: "Tanduay Gold rum, Kahlua, cardamom latik", price: 15 },
  { name: "Muz Manhattan", desc: "Tanduay Double rum, Tintilla de Rota, calamansi", price: 15 },
];

export const beers: Dish[] = [
  { name: "Camden Hells 4.6%", desc: "Clean, crisp, dry lager", price: 5.5 },
  { name: "Lucky Saint 0.5%", desc: "Low alcohol, bottled", price: 4.5 },
];

export const softs: Dish[] = [
  { name: "Palawan Cooler", desc: "Coconut, pandan syrup, lime, soda", price: 6 },
  { name: "Calamansi Iced Tea", desc: "Rosemary, cold brew black tea, ginger ale", price: 6.5 },
  { name: "Pulang Kanin Pop", desc: "Almave, red rice, raspberry vinegar, ginger, tonic", price: 7.5 },
];

/** "3.5" → "3.50", "14" → "14". Menus show whole pounds bare and pence to two places. */
export function formatPrice(price: number): string {
  return Number.isInteger(price) ? String(price) : price.toFixed(2);
}
