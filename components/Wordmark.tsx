import type { CSSProperties } from "react";

/**
 * The BELLY logo as live text in Gertie (loaded from the Adobe Fonts kit in app/layout.tsx), so
 * it stays sharp at any size. Its box keeps the old 900×224 PNG's shape and margins, so layouts
 * built around the image line up the same. Size it with `width` (or `--wm` in CSS).
 *
 * With `label` it is announced as an image of that name; without one it is hidden from
 * assistive tech (use that when a parent link or heading already names it). translate="no" keeps
 * browser page translation from turning the name into a word.
 */
export default function Wordmark({
  label,
  width,
  className,
  style,
}: {
  label?: string;
  width?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const size = width ? ({ "--wm": width } as CSSProperties) : undefined;
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  return (
    <span className={className ? `wordmark ${className}` : "wordmark"} style={{ ...size, ...style }} translate="no" {...a11y}>
      BELLY
    </span>
  );
}
