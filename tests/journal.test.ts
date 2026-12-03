import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import cms from "@/lib/cms.json";
import { formatDate, getPost, morePosts, posts } from "@/lib/journal";

const publicDir = join(__dirname, "..", "public");

/** True when `iso` is YYYY-MM-DD and names a real calendar day. */
function isRealIsoDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

const expectPublicFile = (src: string) => {
  expect(src.startsWith("/"), `${src} should be root-relative`).toBe(true);
  const file = join(publicDir, src);
  expect(existsSync(file), `missing ${file}`).toBe(true);
  expect(statSync(file).size).toBeGreaterThan(0);
};

describe("journal posts", () => {
  it("has at least two posts (lead + grid)", () => {
    expect(posts.length).toBeGreaterThanOrEqual(2);
  });

  it("slugs are unique (they are routes and React keys)", () => {
    expect(new Set(posts.map((p) => p.slug)).size).toBe(posts.length);
  });

  it.each(posts)("$slug is URL-safe lowercase-hyphen", (p) => {
    expect(p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(posts)("$slug has a real ISO date", (p) => {
    expect(isRealIsoDate(p.date), p.date).toBe(true);
  });

  it("is sorted newest first", () => {
    const dates = posts.map((p) => p.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it.each(posts)("$slug has non-empty title, label and dek", (p) => {
    expect(p.title.trim()).not.toBe("");
    expect(p.label.trim()).not.toBe("");
    expect(p.dek.trim()).not.toBe("");
    expect(typeof p.alt).toBe("string");
  });

  it.each(posts.filter((p) => p.kind === "ours"))("$slug (our post) has body text", (p) => {
    expect(p.body.some((b) => b.t === "p")).toBe(true);
  });

  it.each(posts.filter((p) => p.kind !== "ours"))("$slug links out over https", (p) => {
    expect(p.link?.href).toMatch(/^https:\/\//);
    expect(p.link?.text.trim()).not.toBe("");
  });

  it.each(posts.filter((p) => p.kind === "press"))("$slug (press) is labelled with its publication", (p) => {
    expect(p.link!.text).toContain(p.label);
  });

  it.each(posts)("$slug: img is a pulled CMS photo under public/", (p) => {
    expect(p.img.startsWith(`${cms.imagePath}/`)).toBe(true);
    expectPublicFile(p.img);
  });

  it.each(posts)("$slug: body blocks are well formed and their photos exist", (p) => {
    for (const b of p.body) {
      if (b.t === "img") expectPublicFile(b.src);
      else if (b.t === "video") expect(b.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      else expect(b.text.trim()).not.toBe("");
    }
  });
});

describe("cms config", () => {
  it("asks only for Belly's posts", () => {
    expect(cms.site).toBe("belly");
    expect(cms.query).toContain("$site in restaurants");
  });

  it("writes the snapshot lib/journal.ts reads", () => {
    expect(cms.snapshot).toBe("lib/journal.snapshot.json");
    expect(cms.imageDir).toBe(`public${cms.imagePath}`);
  });
});

describe("formatDate", () => {
  it("writes ISO dates as DD.MM.YYYY", () => {
    expect(formatDate("2026-05-22")).toBe("22.05.2026");
    expect(formatDate("2026-01-30")).toBe("30.01.2026");
  });

  it("keeps leading zeros", () => {
    expect(formatDate("2026-01-05")).toBe("05.01.2026");
  });

  it.each(posts)("$slug: formats to DD.MM.YYYY", (p) => {
    expect(formatDate(p.date)).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
  });
});

describe("getPost", () => {
  it("finds every post by its slug", () => {
    for (const p of posts) expect(getPost(p.slug)).toBe(p);
  });

  it("returns undefined for an unknown slug", () => {
    expect(getPost("no-such-post")).toBeUndefined();
    expect(getPost("")).toBeUndefined();
  });

  it("is case-sensitive (slugs are lowercase)", () => {
    expect(getPost(posts[0].slug.toUpperCase())).toBeUndefined();
  });
});

describe("morePosts", () => {
  it.each(posts)("$slug: never includes itself and never repeats", (p) => {
    const more = morePosts(p.slug);
    expect(more.map((m) => m.slug)).not.toContain(p.slug);
    expect(new Set(more.map((m) => m.slug)).size).toBe(more.length);
  });

  it("defaults to three posts", () => {
    expect(morePosts(posts[0].slug)).toHaveLength(Math.min(3, posts.length - 1));
  });

  it("returns the posts after this one, in order", () => {
    expect(morePosts(posts[0].slug, 2)).toEqual([posts[1], posts[2]]);
  });

  it("wraps round to the newest after the oldest", () => {
    const last = posts[posts.length - 1];
    expect(morePosts(last.slug, 2)).toEqual([posts[0], posts[1]]);
    const secondLast = posts[posts.length - 2];
    expect(morePosts(secondLast.slug, 3)).toEqual([posts[posts.length - 1], posts[0], posts[1]]);
  });

  it("caps count at posts.length - 1", () => {
    for (const p of posts) {
      const more = morePosts(p.slug, posts.length + 5);
      expect(more).toHaveLength(posts.length - 1);
      expect(more.map((m) => m.slug)).not.toContain(p.slug);
    }
  });

  it("returns nothing for count 0", () => {
    expect(morePosts(posts[0].slug, 0)).toEqual([]);
  });
});
