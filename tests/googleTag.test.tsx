// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GoogleTag, { clearGaCookies, gaCookieNames } from "@/components/GoogleTag";
import { CONSENT_KEY, GA_ID, setConsent } from "@/lib/consent";

// next/script injects each src once per module lifetime, so stand in a marker element that keeps the tests independent.
vi.mock("next/script", () => ({ default: (props: { src: string }) => <i data-script-src={props.src} /> }));

const gaScript = () => document.querySelector(`[data-script-src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"]`);
const w = window;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  delete w.gtag;
  delete w.dataLayer;
  delete w[`ga-disable-${GA_ID}`];
});

describe("GoogleTag", () => {
  it("loads nothing without consent", () => {
    render(<GoogleTag />);
    expect(gaScript()).toBeNull();
    expect(w.gtag).toBeUndefined();
    expect(w.dataLayer).toBeUndefined();
  });

  it("loads nothing after a refusal", () => {
    setConsent({ analytics: false, marketing: false });
    render(<GoogleTag />);
    expect(gaScript()).toBeNull();
    expect(w.gtag).toBeUndefined();
  });

  it("loads gtag.js once analytics is accepted: consent denied by default, then one config that sends the page view", () => {
    setConsent({ analytics: true, marketing: false });
    render(<GoogleTag />);
    expect(gaScript()).not.toBeNull();
    const calls = (w.dataLayer as IArguments[]).map((a) => Array.from(a));
    expect(calls[1]).toEqual(["consent", "default", expect.objectContaining({ analytics_storage: "denied", ad_storage: "denied" })]);
    expect(calls).toContainEqual(["consent", "update", { analytics_storage: "granted" }]);
    // send_page_view is left at its default (true): config sends the first page view, Enhanced Measurement the rest.
    expect(calls).toContainEqual(["config", GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false }]);
    expect(calls.filter((c) => c[0] === "config")).toHaveLength(1);
    expect(calls.filter((c) => c[0] === "event")).toHaveLength(0);
  });

  it("starts when the banner is accepted on the page, and stops sending on withdrawal", () => {
    render(<GoogleTag />);
    expect(gaScript()).toBeNull();
    act(() => setConsent({ analytics: true, marketing: false }));
    expect(gaScript()).not.toBeNull();
    act(() => setConsent({ analytics: false, marketing: false }));
    expect(w[`ga-disable-${GA_ID}`]).toBe(true);
    const calls = (w.dataLayer as IArguments[]).map((a) => Array.from(a));
    expect(calls.at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
  });

  it("puts nothing from Google in the page before consent", () => {
    render(<GoogleTag />);
    expect(document.documentElement.innerHTML).not.toMatch(/googletagmanager|google-analytics/);
    expect(w.gtag).toBeUndefined();
  });

  it.each([
    ["not JSON", "{not json"],
    ["JSON null", "null"],
    ["an array", "[]"],
    ["an empty object", "{}"],
    ["analytics not literally true", JSON.stringify({ analytics: "true", marketing: false, asked: ["analytics"] })],
  ])("loads nothing when the stored record is %s", (_, raw) => {
    localStorage.setItem(CONSENT_KEY, raw);
    render(<GoogleTag />);
    expect(gaScript()).toBeNull();
    expect(w.gtag).toBeUndefined();
    expect(w.dataLayer).toBeUndefined();
  });

  it("loads nothing when storage throws, but an Accept still applies to this page view", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    render(<GoogleTag />);
    expect(gaScript()).toBeNull();
    expect(w.gtag).toBeUndefined();
    act(() => setConsent({ analytics: true, marketing: false }));
    expect(gaScript()).not.toBeNull();
  });

  it("a fresh grant after a withdrawal clears the ga-disable flag and grants again", () => {
    render(<GoogleTag />);
    act(() => setConsent({ analytics: true, marketing: false }));
    expect(w[`ga-disable-${GA_ID}`]).toBe(false);
    act(() => setConsent({ analytics: false, marketing: false }));
    expect(w[`ga-disable-${GA_ID}`]).toBe(true);
    expect(gaScript()).toBeNull();
    act(() => setConsent({ analytics: true, marketing: false }));
    expect(w[`ga-disable-${GA_ID}`]).toBe(false);
    expect(gaScript()).not.toBeNull();
    const calls = (w.dataLayer as IArguments[]).map((a) => Array.from(a));
    expect(calls.filter((c) => c[0] === "consent" && c[1] === "update").at(-1)).toEqual([
      "consent",
      "update",
      { analytics_storage: "granted" },
    ]);
    // gtag was set up once: one js, one default, one config.
    expect(calls.filter((c) => c[0] === "js")).toHaveLength(1);
    expect(calls.filter((c) => c[0] === "config")).toHaveLength(1);
  });

  it("sends no page_view by hand, on any render", () => {
    setConsent({ analytics: true, marketing: false });
    const { rerender } = render(<GoogleTag />);
    rerender(<GoogleTag />);
    const events = (w.dataLayer as IArguments[]).map((a) => Array.from(a)).filter((c) => c[0] === "event");
    expect(events).toHaveLength(0);
  });

  it("expires the GA cookies on withdrawal", () => {
    const set = vi.spyOn(document, "cookie", "set");
    setConsent({ analytics: true, marketing: false });
    render(<GoogleTag />);
    expect(set).not.toHaveBeenCalled();
    act(() => setConsent({ analytics: false, marketing: false }));
    const written = set.mock.calls.map((c) => c[0]);
    for (const name of gaCookieNames()) {
      expect(written).toContain(`${name}=; Max-Age=0; path=/`);
    }
  });

  it("does not touch cookies on a page load without consent", () => {
    const set = vi.spyOn(document, "cookie", "set");
    render(<GoogleTag />);
    expect(set).not.toHaveBeenCalled();
  });

  it("clearGaCookies covers _ga, the _ga_<id> cookie, the host and its parent domain", () => {
    expect(gaCookieNames()).toEqual(["_ga", `_ga_${GA_ID.replace(/^G-/, "")}`]);
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, hostname: "www.example.com" } as Location);
    const set = vi.spyOn(document, "cookie", "set");
    clearGaCookies();
    const written = set.mock.calls.map((c) => c[0]);
    expect(written).toEqual([
      "_ga=; Max-Age=0; path=/",
      "_ga=; Max-Age=0; path=/; domain=.www.example.com",
      "_ga=; Max-Age=0; path=/; domain=.example.com",
      `_ga_${GA_ID.replace(/^G-/, "")}=; Max-Age=0; path=/`,
      `_ga_${GA_ID.replace(/^G-/, "")}=; Max-Age=0; path=/; domain=.www.example.com`,
      `_ga_${GA_ID.replace(/^G-/, "")}=; Max-Age=0; path=/; domain=.example.com`,
    ]);
  });

  it("clearGaCookies also covers every parent domain of a deeper host, as a workers.dev preview has", () => {
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, hostname: "belly.rough-pine.workers.dev" } as Location);
    const set = vi.spyOn(document, "cookie", "set");
    clearGaCookies();
    const written = set.mock.calls.map((c) => c[0]);
    for (const d of ["belly.rough-pine.workers.dev", "rough-pine.workers.dev", "workers.dev"]) {
      expect(written).toContain(`_ga=; Max-Age=0; path=/; domain=.${d}`);
    }
    expect(written).not.toContain("_ga=; Max-Age=0; path=/; domain=.dev");
  });
});
