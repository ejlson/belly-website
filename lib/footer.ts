/** Footer data kept out of the client component so tests can import it. */

export const footerPages = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu/" },
  { label: "Wine", href: "/menu/#wine" },
  { label: "Story", href: "/story/" },
  { label: "Press", href: "/story/#press" },
  { label: "Gallery", href: "/gallery/" },
  { label: "Journal", href: "/journal/" },
] as const;

/** Small print under the footer: legal pages. */
export const footerLegal = [{ label: "Privacy", href: "/privacy/" }] as const;

/** "Belly Bistro Ltd · Registered in England and Wales, no. 123 · Registered office: …", or null until site.company is filled in. */
export function companyLine(c: { name: string; number: string; registeredOffice: string }): string | null {
  if (!c.name || !c.number || !c.registeredOffice) return null;
  return `${c.name} · Registered in England and Wales, no. ${c.number} · Registered office: ${c.registeredOffice}`;
}

/** UK number as written ("020 7424 9671") → "tel:+442074249671". */
export function telHref(phone: string): string {
  return `tel:+44${phone.replace(/\s/g, "").replace(/^0/, "")}`;
}
