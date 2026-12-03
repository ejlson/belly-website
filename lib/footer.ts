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

/** UK number as written ("020 7424 9671") → "tel:+442074249671". */
export function telHref(phone: string): string {
  return `tel:+44${phone.replace(/\s/g, "").replace(/^0/, "")}`;
}
