import type { Metadata } from "next";
import Link from "next/link";
import JournalCard from "@/components/JournalCard";
import { Reveal, RevealImage, Words } from "@/components/Reveal";
import { formatDate, posts } from "@/lib/journal";

export const metadata: Metadata = {
  title: "Journal",
  description: "Notes from the kitchen, the bar and the room at Belly Bistro, Kentish Town.",
};

/** Journal 2 on the canvas: the newest post as the lead, the rest three across. */
export default function JournalPage() {
  const [lead, ...rest] = posts;
  // Press posts are labelled with their publication; the running line groups them as "Press".
  const categories = [...new Set(posts.map((p) => (p.kind === "press" ? "Press" : p.label)))];

  return (
    <>
      {/* Running line */}
      <div className="pad journal-line">
        <Reveal>
          <h1 style={{ margin: 0, font: "inherit" }}>The Belly Journal</h1>
        </Reveal>
        <Reveal delay={0.1} className="muted journal-line__cats">{categories.join(" · ")}</Reveal>
      </div>

      {/* Lead story */}
      <section className="pad" aria-label="Latest" style={{ paddingTop: 40 }}>
        <Link href={`/journal/${lead.slug}/`} className="jcard jlead">
          <RevealImage src={lead.img} alt="" ratio="21 / 9" parallax={6} />
          <div className="grid12 jlead__text">
            <Reveal delay={0.1} style={{ gridColumn: "1 / span 3" }} className="jlead__meta">
              <span style={{ color: "var(--red)" }}>Latest</span>
              <span>
                {lead.label} · <time dateTime={lead.date}>{formatDate(lead.date)}</time>
              </span>
            </Reveal>
            <div style={{ gridColumn: "4 / span 6" }}>
              <Words as="h2" text={lead.title} className="jcard__title jlead__title" />
            </div>
            <Reveal delay={0.2} style={{ gridColumn: "10 / span 3" }}>
              <p className="soft" style={{ margin: 0 }}>
                {lead.dek} <span className="ul" style={{ color: "var(--ink)" }}>Read</span>
              </p>
            </Reveal>
          </div>
        </Link>
      </section>

      {/* Three-up grid */}
      <section className="pad" aria-labelledby="more-h" style={{ padding: "160px var(--gutter)" }}>
        <Reveal>
          <h2 id="more-h" className="cap" style={{ margin: "0 0 32px", fontWeight: 400 }}>More from the Journal</h2>
        </Reveal>
        <div className="journal-grid">
          {rest.map((p, i) => (
            <JournalCard key={p.slug} post={p} delay={(i % 3) * 0.08} />
          ))}
        </div>
      </section>
    </>
  );
}
