import { describe, expect, it } from "vitest";
import { createScrollMemory } from "@/lib/scrollMemory";

describe("scroll memory", () => {
  it("returns the last position saved for a page", () => {
    const m = createScrollMemory();
    m.save("/menu/", 400);
    m.save("/menu/", 1200);
    expect(m.get("/menu/")).toBe(1200);
  });

  it("keeps pages apart, including the query string", () => {
    const m = createScrollMemory();
    m.save("/gallery/", 300);
    m.save("/gallery/?view=grid", 900);
    expect(m.get("/gallery/")).toBe(300);
    expect(m.get("/gallery/?view=grid")).toBe(900);
  });

  it("knows nothing about pages it hasn't seen", () => {
    expect(createScrollMemory().get("/story/")).toBeUndefined();
  });

  it("forgets the least recently saved page past its limit", () => {
    const m = createScrollMemory(2);
    m.save("/a/", 1);
    m.save("/b/", 2);
    m.save("/a/", 10); // touching /a/ makes /b/ the oldest
    m.save("/c/", 3);
    expect(m.get("/b/")).toBeUndefined();
    expect(m.get("/a/")).toBe(10);
    expect(m.get("/c/")).toBe(3);
  });
});
