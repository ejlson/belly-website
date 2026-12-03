"use client";

import { useEffect, useRef } from "react";

type Spring = { x: number; y: number; vx: number; vy: number };
/*
 * The glyphs are Gertie (the BELLY wordmark's face), laid out as the text "( . )" would set at SIZE
 * inside the 300×200 box. Measured from Gertie 900: "( . )" advances 1.773em, so 169px fills 300 wide;
 * the parens' ink is 0.918em tall with its middle 0.35em above the baseline, so a baseline of 159
 * centres them on y=100. The period sits low, as it does in the text marks, with its middle at DOT_Y.
 * PAREN_L/R are the parens' ink centres, which double as their wobble pivots.
 */
const SIZE = 169;
const BASELINE = 159;
const DOT_Y = 132;
const PAREN_L = 34;
const PAREN_R = 266;

const spring = (): Spring => ({ x: 0, y: 0, vx: 0, vy: 0 });

/** Under-damped spring step: overshoots and settles, which is what makes it jiggle. */
function step(p: Spring, tx: number, ty: number, k: number, damping: number) {
  p.vx = (p.vx + (tx - p.x) * k) * damping;
  p.vy = (p.vy + (ty - p.y) * k) * damping;
  p.x += p.vx;
  p.y += p.vy;
}

/**
 * The ( . ) mark, set in Gertie like the wordmark, as a little belly. It breathes, and leans toward the cursor wherever
 * it is on the page: the navel is soft and lags, the sides are firmer, so it wobbles.
 * Still for reduced motion; the loop only runs while the mark is on screen.
 */
export default function BellyMark({ wobble = 1, className }: { wobble?: number; className?: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const bodyRef = useRef<SVGGElement>(null);
  const leftRef = useRef<SVGGElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const rightRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    let target = { x: 0, y: 0, near: 0 };
    const L = spring(), D = spring(), R = spring();
    let raf = 0;
    let visible = false;
    const t0 = performance.now();

    // Only remember where the pointer is; the target is worked out each frame while the mark is
    // on screen, so it stays right when the page scrolls under a still cursor and costs nothing off screen.
    let pointer: { x: number; y: number } | null = null;
    const onMove = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; };
    const onLeave = () => { pointer = null; };
    const aim = () => {
      const r = svg.getBoundingClientRect();
      if (!pointer || !r.width) { target = { x: 0, y: 0, near: 0 }; return; }
      const dx = pointer.x - (r.left + r.width / 2);
      const dy = pointer.y - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      // Reach scales with the viewport, so a small mark still notices the cursor across the footer.
      const m = Math.min(dist / Math.max(r.width * 2.2, window.innerWidth * 0.35), 1);
      target = { x: (dx / dist) * m, y: (dy / dist) * m, near: 1 - m };
    };

    let last = 0;
    const tick = (now: number) => {
      const w = wobble;
      aim();
      // Springs are tuned per 60Hz frame: step once per 1/60s elapsed so 120Hz screens wobble at the same speed.
      const steps = last ? Math.min(Math.max(Math.round((now - last) / (1000 / 60)), 0), 4) : 1;
      last = now;
      for (let i = 0; i < steps; i++) {
        step(D, target.x * 30 * w, target.y * 26 * w, 0.05, 0.88);
        step(L, target.x * 9 * w - target.near * 7 * w, target.y * 6 * w, 0.09, 0.82);
        step(R, target.x * 9 * w + target.near * 7 * w, target.y * 6 * w, 0.08, 0.83);
      }
      const breathe = 1 + Math.sin((now - t0) / 900) * 0.018;
      const sp = Math.min(Math.hypot(D.vx, D.vy) * 0.035, 0.22);
      const ang = (Math.atan2(D.vy, D.vx) * 180) / Math.PI;
      bodyRef.current?.setAttribute("transform", `translate(150 100) scale(${breathe}) translate(-150 -100)`);
      dotRef.current?.setAttribute(
        "transform",
        `translate(${150 + D.x} ${DOT_Y + D.y}) rotate(${ang}) scale(${1 + sp} ${1 - sp * 0.5}) rotate(${-ang}) translate(-150 ${-DOT_Y})`,
      );
      leftRef.current?.setAttribute("transform", `translate(${L.x} ${L.y}) rotate(${L.x * 0.35} ${PAREN_L} 100)`);
      rightRef.current?.setAttribute("transform", `translate(${R.x} ${R.y}) rotate(${R.x * 0.35} ${PAREN_R} 100)`);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(svg);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, [wobble]);

  return (
    <svg ref={svgRef} className={className} viewBox="0 0 300 200" fill="currentColor" aria-hidden="true" focusable="false" style={{ overflow: "visible" }}>
      <g ref={bodyRef} style={{ font: `900 ${SIZE}px gertie, var(--serif)` }} textAnchor="middle">
        <g ref={leftRef}><text x={PAREN_L} y={BASELINE}>(</text></g>
        <g ref={dotRef}><text x={150} y={BASELINE}>.</text></g>
        <g ref={rightRef}><text x={PAREN_R} y={BASELINE}>)</text></g>
      </g>
    </svg>
  );
}
