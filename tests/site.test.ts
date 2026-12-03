import { describe, expect, it } from "vitest";
import { site } from "@/lib/site";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** "Wed – Fri" → ["Wed","Thu","Fri"]; "Sat" → ["Sat"]. Accepts -, – or — as the range dash. */
function expandDays(label: string): string[] {
  const parts = label.split(/\s*[-–—]\s*/).map((p) => p.trim());
  for (const p of parts) expect(DAYS, `unknown day "${p}" in "${label}"`).toContain(p);
  if (parts.length === 1) return parts;
  expect(parts.length, label).toBe(2);
  const a = DAYS.indexOf(parts[0] as (typeof DAYS)[number]);
  const b = DAYS.indexOf(parts[1] as (typeof DAYS)[number]);
  expect(b, `range runs backwards: "${label}"`).toBeGreaterThan(a);
  return DAYS.slice(a, b + 1);
}

describe("site.booking", () => {
  const url = new URL(site.booking);

  it("is https", () => {
    expect(url.protocol).toBe("https:");
  });

  it("is on opentable.co.uk", () => {
    expect(url.hostname === "opentable.co.uk" || url.hostname.endsWith(".opentable.co.uk")).toBe(true);
  });

  it("keeps the restaurant ref from the spec", () => {
    expect(url.searchParams.get("restref")).toBe("387702");
  });
});

describe("site.hours", () => {
  it("covers Mon to Sun exactly once, in order", () => {
    const days = site.hours.flatMap((h) => expandDays(h.days));
    expect(days).toEqual([...DAYS]);
  });

  it("every entry has a time", () => {
    for (const h of site.hours) expect(h.time.trim().length, h.days).toBeGreaterThan(0);
  });
});
