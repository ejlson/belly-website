// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CookieBanner, { ConsentControl } from "@/components/CookieBanner";
import { CONSENT_KEY, DISMISS_KEY, readConsent, setConsent } from "@/lib/consent";

vi.mock("next/link", () => ({
  default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

const banner = () => screen.queryByRole("region", { name: "Cookie choices" });
const button = (name: string) => screen.getByRole("button", { name });

describe("cookie banner", () => {
  it("shows when the visitor hasn't answered, with a link to the privacy notice", () => {
    render(<CookieBanner />);
    expect(banner()).not.toBeNull();
    expect(screen.getByRole("link", { name: "Privacy notice" }).getAttribute("href")).toBe("/privacy/");
  });

  it("Accept grants analytics, never marketing, and hides the banner", () => {
    render(<CookieBanner />);
    fireEvent.click(button("Accept"));
    expect(readConsent()).toEqual({ analytics: true, marketing: false, asked: ["analytics"] });
    expect(banner()).toBeNull();
  });

  it("Decline records a refusal and hides the banner", () => {
    render(<CookieBanner />);
    fireEvent.click(button("Decline"));
    expect(readConsent()).toEqual({ analytics: false, marketing: false, asked: ["analytics"] });
    expect(banner()).toBeNull();
  });

  it("Preferences opens unticked boxes, with Marketing disabled; Save with nothing ticked is a refusal", () => {
    render(<CookieBanner />);
    fireEvent.click(button("Preferences"));
    const marketing = screen.getByRole("checkbox", { name: "Marketing" }) as HTMLInputElement;
    const analytics = screen.getByRole("checkbox", { name: "Analytics" }) as HTMLInputElement;
    expect(marketing.disabled).toBe(true);
    expect(marketing.checked).toBe(false);
    expect(analytics.checked).toBe(false);
    expect(screen.getByText("Not used on this site. We run no advertising or marketing cookies.")).toBeTruthy();
    fireEvent.click(button("Save"));
    expect(readConsent()).toEqual({ analytics: false, marketing: false, asked: ["analytics"] });
    expect(banner()).toBeNull();
  });

  it("Save with Analytics ticked grants analytics only", () => {
    render(<CookieBanner />);
    fireEvent.click(button("Preferences"));
    fireEvent.click(screen.getByRole("checkbox", { name: "Analytics" }));
    fireEvent.click(button("Save"));
    expect(readConsent()).toEqual({ analytics: true, marketing: false, asked: ["analytics"] });
    expect(banner()).toBeNull();
  });

  it("the × records no consent, only a session note, and hides the banner", () => {
    render(<CookieBanner />);
    fireEvent.click(button("Close without accepting"));
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(sessionStorage.getItem(DISMISS_KEY)).toBe("1");
    expect(banner()).toBeNull();
  });

  it("stays hidden once answered, and after the × in the same visit", () => {
    setConsent({ analytics: false, marketing: false });
    render(<CookieBanner />);
    expect(banner()).toBeNull();
    cleanup();
    localStorage.clear();
    sessionStorage.setItem(DISMISS_KEY, "1");
    render(<CookieBanner />);
    expect(banner()).toBeNull();
  });

  it("Accept and Decline share one style; only Preferences is outlined", () => {
    render(<CookieBanner />);
    expect(button("Accept").className).toBe(button("Decline").className);
    expect(button("Preferences").className).toContain("cookie__btn--outline");
  });
});

describe("cookie banner: damaged records and blocked storage", () => {
  it.each([
    ["not JSON", "{not json"],
    ["JSON null", "null"],
    ["a number", "42"],
    ["true", "true"],
    ["an array", "[]"],
    ["an empty object", "{}"],
    ["a record without an asked list", JSON.stringify({ analytics: false, marketing: false })],
  ])("asks again when the stored record is %s", (_, raw) => {
    localStorage.setItem(CONSENT_KEY, raw);
    render(<CookieBanner />);
    expect(banner()).not.toBeNull();
  });

  it("shows when storage throws, and Accept still closes it for this page view", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    render(<CookieBanner />);
    expect(banner()).not.toBeNull();
    expect(() => fireEvent.click(button("Accept"))).not.toThrow();
    expect(banner()).toBeNull();
  });

  it("the × still closes it when sessionStorage throws", () => {
    render(<CookieBanner />);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(() => fireEvent.click(button("Close without accepting"))).not.toThrow();
    expect(banner()).toBeNull();
  });
});

describe("cookie banner: the × is for this visit only", () => {
  it("stays closed on the next page in the same visit, and comes back next visit", () => {
    const first = render(<CookieBanner />);
    fireEvent.click(button("Close without accepting"));
    first.unmount();
    render(<CookieBanner />); // next page, same tab
    expect(banner()).toBeNull();
    cleanup();
    sessionStorage.clear(); // the tab was closed
    render(<CookieBanner />);
    expect(banner()).not.toBeNull();
    expect(readConsent()).toBeNull();
  });
});

describe("consent control (privacy page)", () => {
  it("turns analytics on and off", () => {
    render(<ConsentControl />);
    expect(screen.getByText("Analytics: off. You have not made a choice yet.")).toBeTruthy();
    fireEvent.click(button("Turn on"));
    expect(readConsent()?.analytics).toBe(true);
    expect(screen.getByText("Analytics: on for this browser.")).toBeTruthy();
    fireEvent.click(button("Turn off"));
    expect(readConsent()?.analytics).toBe(false);
    expect(screen.getByText("Analytics: off for this browser.")).toBeTruthy();
  });

  it("follows a choice made in the banner on the same page", () => {
    render(<ConsentControl />);
    act(() => setConsent({ analytics: true, marketing: false }));
    expect(screen.getByText("Analytics: on for this browser.")).toBeTruthy();
  });
});

describe("cookie banner: --consent-h for the ( . ) badge", () => {
  it("is the card's layout height plus its CSS bottom offset, which a transform doesn't change", () => {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(150);
    const real = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
      const cs = real(el, pseudo);
      return (el as Element).classList?.contains("cookie") ? ({ ...cs, bottom: "8px" } as CSSStyleDeclaration) : cs;
    });
    // Mid-animation the box is 12px low; the measurement must not use it.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ height: 150, bottom: window.innerHeight + 4 } as DOMRect);
    render(<CookieBanner />);
    expect(document.documentElement.style.getPropertyValue("--consent-h")).toBe("158px");
    fireEvent.click(button("Decline"));
    expect(document.documentElement.style.getPropertyValue("--consent-h")).toBe("");
  });
});
