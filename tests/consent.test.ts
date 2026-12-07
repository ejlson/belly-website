// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_KEY,
  DISMISS_KEY,
  GA_ID,
  needsAsking,
  readConsent,
  readDismissed,
  setConsent,
  setDismissed,
  subscribeConsent,
} from "@/lib/consent";

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("consent store", () => {
  it("uses Belly's own keys and GA4 ID", () => {
    expect(CONSENT_KEY).toBe("belly-consent-v1");
    expect(DISMISS_KEY).toBe("belly-consent-asked-v1");
    expect(GA_ID).toBe("G-L85S7GQELC");
  });

  it("reads null before anyone has answered, and that needs asking", () => {
    expect(readConsent()).toBeNull();
    expect(needsAsking(null)).toBe(true);
  });

  it("writes a choice, stamps what was asked, and reads it back", () => {
    setConsent({ analytics: true, marketing: false });
    expect(JSON.parse(localStorage.getItem(CONSENT_KEY)!)).toEqual({ analytics: true, marketing: false, asked: ["analytics"] });
    const r = readConsent();
    expect(r).toEqual({ analytics: true, marketing: false, asked: ["analytics"] });
    expect(needsAsking(r)).toBe(false);
  });

  it("a refusal is remembered too", () => {
    setConsent({ analytics: false, marketing: false });
    expect(readConsent()?.analytics).toBe(false);
    expect(needsAsking(readConsent())).toBe(false);
  });

  it("tells same-tab subscribers, and stops when unsubscribed", () => {
    const fn = vi.fn();
    const off = subscribeConsent(fn);
    setConsent({ analytics: true, marketing: false });
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({ analytics: true }));
    off();
    setConsent({ analytics: false, marketing: false });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("treats unparseable JSON as not asked", () => {
    localStorage.setItem(CONSENT_KEY, "{not json");
    expect(readConsent()).toBeNull();
  });

  it("never reads anything but an explicit true as a grant", () => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: "yes", marketing: 1, asked: ["analytics", "nonsense"] }));
    expect(readConsent()).toEqual({ analytics: false, marketing: false, asked: ["analytics"] });
  });

  it("asks again when a record has no asked list (one we didn't write)", () => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: true }));
    const r = readConsent();
    expect(r?.asked).toEqual([]);
    expect(needsAsking(r)).toBe(true);
  });

  it("treats a non-object record as not asked", () => {
    localStorage.setItem(CONSENT_KEY, "null");
    expect(readConsent()).toBeNull();
    localStorage.setItem(CONSENT_KEY, "true");
    expect(readConsent()).toBeNull();
  });

  it("survives blocked storage: reads as not asked, writes still reach listeners", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(readConsent()).toBeNull();
    expect(readDismissed()).toBe(false);
    const fn = vi.fn();
    const off = subscribeConsent(fn);
    expect(() => setConsent({ analytics: true, marketing: false })).not.toThrow();
    expect(fn).toHaveBeenCalledWith(expect.objectContaining({ analytics: true }));
    expect(() => setDismissed()).not.toThrow();
    off();
  });

  it("the dismissal is session-only and records no consent", () => {
    setDismissed();
    expect(sessionStorage.getItem(DISMISS_KEY)).toBe("1");
    expect(readDismissed()).toBe(true);
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
  });
});
