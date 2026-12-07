// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BookingProvider } from "@/components/Booking";

afterEach(cleanup);

const root = () => document.documentElement;

describe("booking panel: data-booking-open on <html>", () => {
  it("is set while the panel is open and cleared on close", () => {
    render(<BookingProvider>page</BookingProvider>);
    expect(root().hasAttribute("data-booking-open")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Book a table" }));
    expect(root().hasAttribute("data-booking-open")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(root().hasAttribute("data-booking-open")).toBe(false);
  });

  it("is cleared on Escape and on unmount", () => {
    const { unmount } = render(<BookingProvider>page</BookingProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Book a table" }));
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(root().hasAttribute("data-booking-open")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Book a table" }));
    expect(root().hasAttribute("data-booking-open")).toBe(true);
    unmount();
    expect(root().hasAttribute("data-booking-open")).toBe(false);
  });
});
