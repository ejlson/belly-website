import Link from "next/link";

export default function NotFound() {
  return (
    <section className="centred pad" style={{ padding: "160px var(--gutter) 200px" }}>
      <span className="dot" aria-hidden="true" style={{ fontSize: 120, fontWeight: 300 }}>( . )</span>
      <h1 style={{ margin: 0, font: "inherit", fontSize: 36 }}>This table isn’t set.</h1>
      <p className="muted" style={{ margin: 0 }}>The page you were after doesn’t exist.</p>
      <Link className="ul" href="/">Back to Belly</Link>
    </section>
  );
}
