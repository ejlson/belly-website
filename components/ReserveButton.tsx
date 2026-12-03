"use client";

import { useBooking } from "./Booking";

/** "Book online" in running text: opens the reservations panel. */
export function ReserveButton({ label = "Book online" }: { label?: string }) {
  const { open } = useBooking();
  return (
    <button type="button" className="ul" onClick={open} style={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}>
      {label}
    </button>
  );
}
