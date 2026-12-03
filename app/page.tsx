import HeroFilm from "@/components/HeroFilm";
import LogoRise from "@/components/LogoRise";
import MenusIndex from "@/components/MenusIndex";
import { Reveal, RevealImage, Words } from "@/components/Reveal";
import { ReserveButton } from "@/components/ReserveButton";
import { img, site } from "@/lib/site";

export default function Home() {
  return (
    <>
      {/* Masthead: the wordmark runs edge to edge (canvas page v2a) */}
      <section className="masthead pad" aria-label="Belly Bistro">
        <LogoRise />
        <Reveal className="masthead__line" y={12} delay={0.9}>
          <span>{site.address.line1}, London NW1</span>
          <span className="opt muted">French–Filipino bistro</span>
          <span>Wed – Sun · Michelin Selected 2026</span>
        </Reveal>
      </section>

      <HeroFilm />

      {/* Statement */}
      <section className="statement pad" aria-label="About">
        <div className="grid12">
          <Reveal className="cap" style={{ gridColumn: "1 / span 3", paddingTop: 14 }}>The bistro</Reveal>
          <div style={{ gridColumn: "4 / span 7", display: "flex", flexDirection: "column", gap: 40 }}>
            <Words
              className="statement__big"
              text="A cosy, sunlit corner of Kentish Town, where classic bistro cooking and good steak meet the food of the Philippines. Kinilaw next to grilled cuts, a curated list of natural wine, a full bar, and easy neighbourhood hospitality."
            />
            <Reveal delay={0.2}>
              <p className="soft" style={{ margin: 0, maxWidth: "46ch" }}>
                Belly is the latest from the Maginhawa Group, founded by Omar Shah. Come for a glass of wine, a long lunch, or a full evening feast.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Image pair */}
      <section className="pair" aria-label="The kitchen" style={{ paddingLeft: "var(--inset)", paddingRight: "var(--inset)" }}>
        <RevealImage src={img.saltsteak} alt="The chef salting a steak at the pass" parallax={6} />
        <RevealImage src={img.kinilaw} alt="Ikijime trout kinilaw" parallax={10} delay={0.12} />
      </section>

      <Reveal className="dot" style={{ paddingTop: 180 }}>
        <span aria-hidden="true">( . )</span>
      </Reveal>

      {/* Menus index */}
      <section className="menus pad" aria-labelledby="menus-h">
        <div className="grid12" style={{ alignItems: "start" }}>
          <div style={{ gridColumn: "1 / span 5", display: "flex", flexDirection: "column", gap: 28 }}>
            <Reveal>
              <h2 id="menus-h" className="cap" style={{ margin: 0, fontWeight: 400 }}>Our menus</h2>
            </Reveal>
            <MenusIndex />
            <Reveal delay={0.15}>
              <p className="soft" style={{ margin: 0, maxWidth: "34ch" }}>
                Fish, cuts and market prices change daily. The chalkboard in the room has today’s.
              </p>
            </Reveal>
          </div>
          <RevealImage
            src={img.caldereta}
            alt="Seafood caldereta with clams, mussels and squid"
            ratio="2 / 3"
            parallax={8}
            style={{ gridColumn: "8 / span 4", marginTop: 120 }}
          />
        </div>
      </section>

      {/* Overlapping collage over a faded wordmark */}
      <section className="collage pad" aria-label="The room">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="collage__ghost" src={img.logo} alt="" aria-hidden="true" style={{ transform: "translateX(-50%)" }} />
        <div className="grid12" style={{ position: "relative" }}>
          <RevealImage
            src={img.room}
            alt="The dining room under the chandelier, white tablecloths and red candles"
            ratio="3 / 2"
            parallax={6}
            style={{ gridColumn: "2 / span 7" }}
          />
          <RevealImage
            src={img.martini}
            alt="A coconut espresso martini at the bar"
            parallax={12}
            className="float"
            style={{ gridColumn: "8 / span 4", marginTop: 360, zIndex: 2 }}
            delay={0.15}
          />
        </div>
      </section>

      <Reveal className="dot" style={{ paddingTop: 200 }}>
        <span aria-hidden="true">( . )</span>
      </Reveal>

      {/* Hours */}
      <section id="hours" className="centred pad" aria-labelledby="hours-h" style={{ paddingTop: 80 }}>
        <Reveal className="centred">
          <h2 id="hours-h" style={{ margin: 0, font: "inherit" }}>Hours</h2>
          <dl className="hours">
            {site.hours.map((h) => (
              <div key={h.days} style={{ display: "contents" }}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
          <p className="muted" style={{ margin: 0, fontSize: 15 }}>{site.lunch}</p>
        </Reveal>
      </section>

      {/* Reservations */}
      <section id="reservations" className="centred pad" aria-labelledby="res-h" style={{ padding: "120px var(--gutter) 200px" }}>
        <Reveal className="centred">
          <h2 id="res-h" style={{ margin: 0, font: "inherit" }}>Reservations</h2>
          <p style={{ margin: 0, fontSize: 15, maxWidth: "46ch" }}>
            Thank you for thinking of us. We take bookings online and keep some tables for walk-ins. Weekends fill quickly, so book ahead. Lunch is calmer and better for little ones.
          </p>
          <ReserveButton />
          <p className="soft" style={{ margin: 0, fontSize: 15, maxWidth: "46ch" }}>
            For tables of 7 or more, email us at {site.email}
            <br />
            or call {site.phone}.
          </p>
          <p className="cap muted" style={{ margin: "24px 0 0", display: "flex", alignItems: "center", gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.michelin} alt="" aria-hidden="true" width={28} height={28} />
            Michelin Selected 2026 · The Infatuation, Best New Restaurants 2025
          </p>
        </Reveal>
      </section>
    </>
  );
}
