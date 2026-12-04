import HeroPair from "@/components/HeroPair";
import MenusIndex from "@/components/MenusIndex";
import { Reveal, RevealImage, Words } from "@/components/Reveal";
import { ReserveButton } from "@/components/ReserveButton";
import Wordmark from "@/components/Wordmark";
import { photo, pic } from "@/lib/photos";
import { restaurantJsonLd } from "@/lib/seo";
import { site } from "@/lib/site";

export default function Home() {
  return (
    <>
      {/* Restaurant facts for search results (address, hours, phone), built from lib/site.ts. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd(photo.shareImage.src)).replace(/</g, "\\u003c") }}
      />
      {/* Hero C from the canvas (after Straker's): two photographs, full bleed, under our nav */}
      <HeroPair />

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
                From the Maginhawa Group and founder Omar Shah. Pull up a stool for a glass, a long lunch, or the full feast.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Image pair */}
      <section className="pair" aria-label="The kitchen" style={{ paddingLeft: "var(--inset)", paddingRight: "var(--inset)" }}>
        <RevealImage {...pic(photo.kitchenLeft)} parallax={6} />
        <RevealImage {...pic(photo.kitchenRight)} parallax={10} delay={0.12} />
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
            {...pic(photo.menusPhoto)}
            ratio="2 / 3"
            parallax={8}
            style={{ gridColumn: "8 / span 4", marginTop: 120 }}
          />
        </div>
      </section>

      {/* Overlapping collage over a faded wordmark */}
      <section className="collage pad" aria-label="The room">
        <Wordmark className="collage__ghost" style={{ transform: "translateX(-50%)" }} />
        <div className="grid12" style={{ position: "relative" }}>
          <RevealImage
            {...pic(photo.collageLarge)}
            ratio="3 / 2"
            parallax={6}
            style={{ gridColumn: "2 / span 7" }}
          />
          <RevealImage
            {...pic(photo.collageSmall)}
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
            <img src={photo.michelin.src} alt="" aria-hidden="true" height={28} width={Math.round((28 * photo.michelin.width) / photo.michelin.height)} />
            Michelin Selected 2026 · The Infatuation, Best New Restaurants 2025
          </p>
        </Reveal>
      </section>
    </>
  );
}
