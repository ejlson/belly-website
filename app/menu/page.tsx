import type { Metadata } from "next";
import CountUp from "@/components/CountUp";
import { Reveal, RevealImage } from "@/components/Reveal";
import { beers, cocktails, food, softs, type Dish } from "@/lib/menu";
import { img } from "@/lib/site";

export const metadata: Metadata = {
  title: "Menu",
  description: "Small plates, large plates from the wood fire, cocktails and natural wine at Belly Bistro, Kentish Town.",
};

function DishList({ items }: { items: Dish[] }) {
  return (
    <ul className="dishes">
      {items.map((d, i) => (
        <li key={d.name}>
          <Reveal className="dish" y={18} delay={Math.min(i * 0.05, 0.35)}>
            <span className="dish__name">
              {d.name}
              {d.tag ? <span className="dish__tag">({d.tag})</span> : null}
              {d.price !== null ? <CountUp value={d.price} /> : null}
            </span>
            {d.desc ? <span className="dish__desc">{d.desc}</span> : null}
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

export default function MenuPage() {
  return (
    <>
      <section className="menu-head centred" aria-labelledby="menu-h">
        <Reveal className="centred">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img.logo} alt="" aria-hidden="true" style={{ width: 220, height: "auto" }} />
          <span className="dot" aria-hidden="true">( . )</span>
          <h1 id="menu-h" style={{ margin: 0, font: "inherit" }}>Menu</h1>
          <p className="muted" style={{ margin: 0, fontSize: 15 }}>6 November 2026 · prices in pounds</p>
          <nav aria-label="Menu sections" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 24px", fontSize: 15 }}>
            <a className="ul" href="#small">Small plates</a>
            <a className="ul" href="#large">Large plates</a>
            <a className="ul" href="#sides">Sides</a>
            <a className="ul" href="#drinks">Drinks</a>
            <a className="ul" href="#wine">Wine</a>
          </nav>
        </Reveal>
      </section>

      {food.map((sec) => (
        <section key={sec.id} id={sec.id} className="menu-sec centred" aria-labelledby={`${sec.id}-h`}>
          <Reveal className="centred" y={12}>
            <span className="dot" aria-hidden="true">( . )</span>
            <h2 id={`${sec.id}-h`} className="cap sec-title" style={{ marginTop: 28 }}>{sec.title}</h2>
          </Reveal>
          <div style={{ maxWidth: 560 }}>
            <DishList items={sec.items} />
          </div>
        </section>
      ))}

      <section className="pair" aria-label="From the kitchen" style={{ padding: "40px var(--inset) 160px" }}>
        <RevealImage src={img.scallops} alt="Scallops on the shell" parallax={8} />
        <RevealImage src={img.caldereta} alt="Seafood caldereta" parallax={8} delay={0.12} />
      </section>

      <section id="drinks" className="menu-sec centred" aria-labelledby="drinks-h">
        <Reveal className="centred" y={12}>
          <span className="dot" aria-hidden="true">( . )</span>
          <h2 id="drinks-h" className="cap sec-title" style={{ marginTop: 28 }}>Cocktails</h2>
        </Reveal>
        <div style={{ maxWidth: 560, marginBottom: 80 }}>
          <DishList items={cocktails} />
        </div>
        <div className="grid12" style={{ maxWidth: 720, width: "100%", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 64 }}>
          <div className="centred" style={{ gap: 20 }}>
            <h3 className="cap" style={{ margin: 0, fontWeight: 400 }}>Beer</h3>
            <DishList items={beers} />
          </div>
          <div className="centred" style={{ gap: 20 }}>
            <h3 className="cap" style={{ margin: 0, fontWeight: 400 }}>Without alcohol</h3>
            <DishList items={softs} />
          </div>
        </div>
      </section>

      <section id="wine" className="pad" aria-labelledby="wine-h" style={{ padding: "40px var(--gutter) 160px" }}>
        <div className="grid12" style={{ alignItems: "center" }}>
          <RevealImage src={img.wine} alt="Tasting red wine at Belly" parallax={8} style={{ gridColumn: "2 / span 4" }} />
          <div style={{ gridColumn: "7 / span 5", display: "flex", flexDirection: "column", gap: 24 }}>
            <Reveal>
              <h2 id="wine-h" className="cap" style={{ margin: 0, fontWeight: 400 }}>Wine</h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p style={{ margin: 0, fontSize: 36, lineHeight: 1.16, letterSpacing: "-0.01em" }}>
                Low intervention, natural and family owned wines, chosen to drink with vinegar, coconut, chilli and smoke.
              </p>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="muted" style={{ margin: 0, fontSize: 15, borderTop: "1px solid var(--line)", paddingTop: 14 }}>
                Ask us for the list by the glass and by the bottle.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="pad" style={{ paddingBottom: 80 }}>
        <p className="muted" style={{ margin: 0, fontSize: 14, maxWidth: "70ch" }}>
          Food may contain or come into contact with allergens. Please tell a member of staff about any allergies or dietary requirements before ordering. (V) vegetarian · (VG) vegan. A discretionary 13.5% service charge will be added to your bill.
        </p>
      </section>
    </>
  );
}
