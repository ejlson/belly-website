/* The wine list, typed from Belly's published list (bellylondon.com/wine,
   "Drinks 04.26" image). It is not in the CMS, so it lives here: edit this
   file when the list changes. Prices are in pounds. Three regions are
   corrected from the printed list: Brunello (Tuscany, not Veneto), Rosso
   Piceno (Marche, not Abruzzo) and Tokaj (the region; Tokaji is the wine). */

export type Wine = {
  /** Producer and cuvée, as the list prints them. */
  name: string;
  region: string;
  grapes: string;
  /** Poured by Coravin (by the glass from a bottle that stays sealed). */
  coravin?: boolean;
  /** Glass size when it is not the standard pour, e.g. "75ml" for sweet wine. */
  glassSize?: string;
  glass?: number;
  carafe?: number;
  bottle: number;
};

export type WineSection = { id: string; title: string; wines: Wine[] };

export const wine: WineSection[] = [
  {
    id: "wine-sparkling",
    title: "Sparkling",
    wines: [
      { name: "Testalonga ‘I Am Ninja’", region: "Swartland, South Africa", grapes: "Chenin Blanc", glass: 12, bottle: 60 },
      { name: "Loxarel ‘A Pel Barba Roja, Redbeard’", region: "Penedès, Spain", grapes: "Red Xarel-lo, Red Grenache", glass: 12.5, bottle: 65 },
      { name: "Maxime Blin ‘Carte Blanche’ Zero Dosage", region: "Champagne, France", grapes: "Pinot Noir, Pinot Meunier", bottle: 120 },
    ],
  },
  {
    id: "wine-rose",
    title: "Rosé",
    wines: [
      { name: "Bodega Pirineos ‘3404’ Rosado", region: "Somontano, Spain", grapes: "Tempranillo, Cabernet Sauvignon", glass: 8, carafe: 22, bottle: 36 },
      { name: "I Custodi ‘Alnus’ Etna Rosato", region: "Sicily, Italy", grapes: "Nerello Mascalese, Nerello Cappuccio", glass: 11, carafe: 32, bottle: 60 },
      { name: "Les Terres Promises ‘L’Apostrophe’", region: "Provence, France", grapes: "Carignan, Cinsault, Grenache", bottle: 72 },
    ],
  },
  {
    id: "wine-white",
    title: "White",
    wines: [
      { name: "Other Wines, Jumi-Juma", region: "Southern Moldova", grapes: "Chardonnay, Riesling", glass: 8, carafe: 22, bottle: 36 },
      { name: "Bodega Mengoba ‘Brezo’", region: "Bierzo, Spain", grapes: "Godello", glass: 9, carafe: 26, bottle: 44 },
      { name: "DB Schmitt ‘Alexanderhof’", region: "Rheinhessen, Germany", grapes: "Riesling", glass: 10.5, carafe: 30, bottle: 51 },
      { name: "Nicolas Reau ‘Attention Chenin Merchant’", region: "Loire, France", grapes: "Chenin Blanc", bottle: 65 },
      { name: "Clos Lapeyre ‘Evidencia’", region: "Jurançon, France", grapes: "Petit & Gros Manseng", coravin: true, glass: 13, carafe: 38, bottle: 74 },
      { name: "Ramiro Ibáñez, UBE ‘El Reventón’", region: "Andalucía, Spain", grapes: "Palomino", coravin: true, glass: 14, carafe: 41, bottle: 82 },
      { name: "Ventisquero ‘Tara’", region: "Atacama Valley, Chile", grapes: "Sauvignon Blanc", bottle: 91 },
      { name: "Colette Gros ‘1er Cru, Les Fourneaux’", region: "Chablis, France", grapes: "Chardonnay", bottle: 140 },
    ],
  },
  {
    id: "wine-orange",
    title: "Orange",
    wines: [
      { name: "Jumping Juice ‘Orange’", region: "Riverland, South Australia", grapes: "Vermentino, Fiano, Muscat", glass: 10.5, carafe: 31, bottle: 62 },
      { name: "Alonso & Pedrajo ‘La Pequeñita’", region: "Rioja, Spain", grapes: "Maturana Blanca", coravin: true, glass: 16.5, carafe: 48, bottle: 98 },
      { name: "Princic ‘Bianco Sivi’", region: "Friuli, Italy", grapes: "Pinot Grigio", bottle: 127 },
    ],
  },
  {
    id: "wine-red",
    title: "Red",
    wines: [
      { name: "Radford Dale ‘Vinum’", region: "Stellenbosch, South Africa", grapes: "Pinotage", glass: 8, carafe: 22, bottle: 36 },
      { name: "Chevalerie ‘Franc de Porc’ Bourgueil", region: "Loire, France", grapes: "Cabernet Franc", glass: 9.5, carafe: 27, bottle: 46 },
      { name: "Clos de Gamot ‘Cahors’", region: "South West, France", grapes: "Malbec", glass: 10.5, carafe: 30, bottle: 51 },
      { name: "La Biancara ‘Masieri’", region: "Veneto, Italy", grapes: "Merlot, Tai Rosso", bottle: 64 },
      { name: "Heya ‘Kanz’", region: "Batroun Mountains, Lebanon", grapes: "Grenache, Syrah", coravin: true, glass: 13, carafe: 37, bottle: 73 },
      { name: "Aurora Rosso Piceno", region: "Marche, Italy", grapes: "Montepulciano, Sangiovese, Cabernet Sauvignon", coravin: true, glass: 14, carafe: 41, bottle: 82 },
      { name: "2004 ‘Urbina’ Gran Reserva Especial", region: "Rioja, Spain", grapes: "Tempranillo", bottle: 98 },
      { name: "La Palazzetta ‘Brunello di Montalcino’", region: "Tuscany, Italy", grapes: "Sangiovese Grosso", bottle: 125 },
    ],
  },
  {
    id: "wine-sweet",
    title: "Sweet",
    wines: [
      { name: "Tokaj-Hétszőlő, Late Harvest", region: "Tokaj, Hungary", grapes: "Furmint", glassSize: "75ml", glass: 10, carafe: 27, bottle: 57 },
      { name: "2017 Cota 45 ‘Pandorga’ Tintilla de Rota", region: "Andalucía, Spain", grapes: "Garnacha", coravin: true, glassSize: "75ml", glass: 21, carafe: 58, bottle: 115 },
    ],
  },
];
