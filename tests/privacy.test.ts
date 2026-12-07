import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const src = readFileSync(join(__dirname, "..", "app/privacy/page.tsx"), "utf8").replace(/\s+/g, " ");

describe("privacy page", () => {
  it("no longer claims the site sets no cookies or runs no analytics", () => {
    expect(src).not.toMatch(/sets no cookies, runs no analytics/i);
    expect(src).not.toMatch(/no cookies, no analytics/i);
    expect(src).not.toMatch(/Nothing about you is stored/i);
    // Other flat claims. "if you don&rsquo;t, it sets no cookies" and "no analytics cookie is set until" are qualified and fine.
    expect(src).not.toMatch(/runs no analytics/i);
    expect(src).not.toMatch(/\bno analytics(?! cookie is set until)/i);
    expect(src).not.toMatch(/(It|This site|This website) sets no cookies/);
    expect(src).not.toMatch(/(don[’']t|don&rsquo;t|do not|never) (use|set) (any )?(cookies|analytics)/i);
    expect(src).not.toMatch(/no cookies, no analytics/i);
  });

  it("describes Google Analytics, its cookies and the way to withdraw", () => {
    expect(src).toContain("Cookies and analytics");
    expect(src).toContain("Google Analytics");
    expect(src).toContain("_ga");
    expect(src).toContain("<ConsentControl />");
    expect(src).toContain('updated = "7 December 2026"');
  });

  it("states the US transfer, the retention limit, the signals switch-off and cookie removal", () => {
    expect(src).toMatch(/United States/);
    expect(src).toMatch(/data bridge/);
    expect(src).toMatch(/standard contractual clauses/);
    expect(src).toMatch(/14 months/);
    expect(src).toMatch(/We have not enabled\s+Google Signals, advertising features or remarketing/);
    expect(src).toMatch(/removes the Google\s+Analytics cookies this site has set/);
    expect(src).not.toMatch(/current visit only/);
  });
});
