import type { Metadata } from "next";
import GalleryView from "@/components/GalleryView";
import { ReserveButton } from "@/components/ReserveButton";
import { Reveal, Words } from "@/components/Reveal";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photographs from Belly Bistro, Kentish Town: the dining room, the open grill, kinilaw, scallops, caldereta and the bar.",
};

export default function GalleryPage() {
  return (
    <>
      {/* Header, as Gallery 3 on the canvas */}
      <section className="pad gal-head" aria-label="Gallery">
        <Reveal>
          <p className="cap muted" style={{ margin: 0 }}>Gallery</p>
        </Reveal>
        <Words as="h1" text="Tablecloths, fire, *kinilaw* and a very good martini." className="gal-head__title" />
      </section>

      <GalleryView />

      {/* Section break, kitchen hours and the way out */}
      <section className="pad gal-coda" aria-labelledby="gal-hours">
        <Reveal>
          <span className="dot" aria-hidden="true">( . )</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 id="gal-hours" className="cap" style={{ margin: 0, fontWeight: 400 }}>Kitchen hours</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <dl className="gal-coda__hours">
            {site.hours.map((h) => (
              <div key={h.days}>
                <dt>{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <Reveal delay={0.15}>
          <ReserveButton />
        </Reveal>
      </section>
    </>
  );
}
