import type { Metadata } from "next";
import Link from "next/link";
import { Reveal, RevealImage, Words } from "@/components/Reveal";
import { press } from "@/lib/press";
import { img, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Story",
  description: "Founded by Omar Shah, Belly brings classic bistros and good steak together with a distinctly Filipino twist.",
};

export default function StoryPage() {
  return (
    <>
      {/* Masthead */}
      <section className="pad" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto minmax(0,1fr)", alignItems: "center", gap: 24, padding: "96px var(--gutter) 120px" }}>
        <Reveal>Our story</Reveal>
        <Reveal delay={0.1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.logo} alt="Belly" style={{ width: 220, height: "auto" }} />
        </Reveal>
        <Reveal delay={0.2} style={{ textAlign: "right" }}>Since 2025</Reveal>
      </section>

      {/* Statement */}
      <section className="pad" aria-label="About Belly" style={{ paddingBottom: 160 }}>
        <div className="grid12">
          <Reveal style={{ gridColumn: "1 / span 3", paddingTop: 14 }}>
            <h1 className="cap" style={{ margin: 0, fontWeight: 400 }}>A bistro with a Filipino heart</h1>
          </Reveal>
          <div style={{ gridColumn: "4 / span 7", display: "flex", flexDirection: "column", gap: 32 }}>
            <Words
              className="statement__big"
              text="Founded by Omar Shah, Belly brings his love for classic bistros and quality steak together with a distinctly Filipino twist."
            />
            <Reveal delay={0.15} className="grid12" style={{ gridTemplateColumns: "repeat(2, minmax(0,1fr))", gap: 32 }}>
              <p className="soft" style={{ margin: 0 }}>
                It’s a space where unique flavours meet familiar comforts, from kinilaw to grilled cuts, all paired with a curated wine list.
              </p>
              <p className="soft" style={{ margin: 0 }}>
                Whether you’re here for a glass of wine, a long lunch or a full evening feast, Belly is where Filipino soul food meets modern dining.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Pair: founder + cellar */}
      <section className="pair" aria-label="People" style={{ padding: "0 var(--inset) 40px" }}>
        <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <RevealImage src={img.omar} alt="Omar Shah, founder of Belly, in a white shirt and a striped apron" parallax={6} />
          <figcaption style={{ fontSize: 14 }}>Omar Shah, founder</figcaption>
        </figure>
        <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 10 }}>
          <RevealImage src={img.wine} alt="Tasting red wine at the bar" parallax={10} delay={0.12} />
          <figcaption style={{ fontSize: 14 }}>Tasting the list</figcaption>
        </figure>
      </section>

      <Reveal className="dot" style={{ paddingTop: 160 }}>
        <span aria-hidden="true">( . )</span>
      </Reveal>

      {/* Family */}
      <section className="centred pad" aria-labelledby="fam-h" style={{ padding: "80px var(--gutter) 160px" }}>
        <Reveal className="centred">
          <h2 id="fam-h" style={{ margin: 0, font: "inherit" }}>The Maginhawa family</h2>
          <p style={{ margin: 0, maxWidth: "48ch", fontSize: 15 }}>
            Over eight food brands, from Caribbean grills to Filipino ice creams, most of them a short walk along Kentish Town Road.
          </p>
          <dl className="hours">
            <dt>Guanabana</dt><dd className="muted">Caribbean</dd>
            <dt>Ramo Ramen</dt><dd className="muted">Filipino ramen</dd>
            <dt>Mamasons</dt><dd className="muted">Filipino ice cream</dd>
          </dl>
        </Reveal>
      </section>

      {/* Press */}
      <section id="press" className="pad" aria-labelledby="press-h" style={{ paddingBottom: 180 }}>
        <div className="grid12">
          <Reveal style={{ gridColumn: "1 / span 3", display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 id="press-h" className="cap" style={{ margin: 0, fontWeight: 400, paddingTop: 6 }}>Press</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.michelin} alt="MICHELIN Selected Restaurant 2026" width={56} height={56} />
          </Reveal>
          <ol style={{ gridColumn: "4 / span 8", listStyle: "none", margin: 0, padding: 0, borderTop: "1px solid rgba(35,31,32,.25)" }}>
            {press.map((p, i) => (
              <li key={p.title}>
                <Reveal className="press-row" y={14} delay={Math.min(i * 0.05, 0.3)}>
                  <span className="muted" style={{ fontSize: 15 }}>{p.source}</span>
                  <span style={{ fontSize: 21, lineHeight: 1.25 }}>{p.title}</span>
                  <span className="muted opt" style={{ fontSize: 15, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{p.date}</span>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Gallery: offset collage over the faded wordmark */}
      <section id="gallery" className="collage pad" aria-labelledby="gal-h" style={{ paddingTop: 0, paddingBottom: 200 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="collage__ghost" src={img.logo} alt="" aria-hidden="true" style={{ top: 320, transform: "translateX(-50%)" }} />
        <Reveal>
          <h2 id="gal-h" className="cap" style={{ position: "relative", margin: "0 0 40px", fontWeight: 400, textAlign: "center" }}>Gallery</h2>
        </Reveal>
        <div className="grid12" style={{ position: "relative", alignItems: "start" }}>
          <RevealImage src={img.cooking} alt="Cooking over the open grill" ratio="3 / 2" parallax={6} style={{ gridColumn: "1 / span 6" }} />
          <RevealImage src={img.fish} alt="Grilled fish of the day" parallax={10} className="float" style={{ gridColumn: "8 / span 4", marginTop: 200 }} delay={0.1} />
          <RevealImage src={img.tenderloin} alt="Sliced beef with sauce on a white tablecloth" ratio="2 / 3" parallax={10} className="float" style={{ gridColumn: "3 / span 3", marginTop: -80 }} />
          <RevealImage src={img.tartare} alt="Steak tartare on potato rosti" ratio="3 / 2" parallax={6} className="float" style={{ gridColumn: "7 / span 5", marginTop: 80 }} delay={0.1} />
        </div>
        <Reveal style={{ position: "relative", marginTop: 64, display: "flex", justifyContent: "center", gap: 32, flexWrap: "wrap" }}>
          <Link className="ul" href="/gallery/">See the whole gallery</Link>
          <a className="ul" href={site.instagram} target="_blank" rel="noopener noreferrer">More on Instagram</a>
        </Reveal>
      </section>
    </>
  );
}
