import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JournalCard from "@/components/JournalCard";
import { ReserveButton } from "@/components/ReserveButton";
import { Reveal, RevealImage, Words } from "@/components/Reveal";
import { formatDate, getPost, morePosts, posts } from "@/lib/journal";

type Props = { params: Promise<{ slug: string }> };

// Static export: every post is built ahead; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.dek,
    openGraph: { title: post.title, description: post.dek, images: [post.img], type: "article" },
  };
}

/** The Article artboard on the canvas. */
export default async function PostPage({ params }: Props) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const [first, second, ...after] = post.body;

  return (
    <>
      <article>
        {/* Title block */}
        <header className="pad centred post-head">
          <Reveal>
            <Link href="/journal/" className="muted post-back">← Journal</Link>
          </Reveal>
          <Reveal delay={0.05}>
            <p className="muted" style={{ margin: 0, fontSize: 15 }}>
              {post.cat} · <time dateTime={post.date}>{formatDate(post.date)}</time>
            </p>
          </Reveal>
          <Words as="h1" text={post.title} className="post-head__title" />
          <Reveal delay={0.2}>
            <p className="soft post-head__dek">{post.dek}</p>
          </Reveal>
        </header>

        <figure className="pad" style={{ margin: 0 }}>
          <RevealImage src={post.img} alt={post.alt} ratio="16 / 9" parallax={6} />
        </figure>

        {/* Body, with "Filed under" in the margin */}
        <div className="pad grid12" style={{ paddingTop: 96 }}>
          <Reveal style={{ gridColumn: "1 / span 3" }} className="post-aside">
            <span className="cap muted">Filed under</span>
            <span>{post.cat}</span>
          </Reveal>
          <Reveal delay={0.1} style={{ gridColumn: "4 / span 6" }} className="post-body">
            <p>{first}</p>
            {second ? <p>{second}</p> : null}
            {post.pull ? (
              <p className="post-pull">
                <span aria-hidden="true" style={{ color: "var(--red)" }}>( . )</span> {post.pull}
              </p>
            ) : null}
            {after.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </Reveal>
        </div>

        {post.pair ? (
          <div className="pair post-pair" style={{ padding: "96px var(--inset) 0" }}>
            <RevealImage src={post.pair[0].src} alt={post.pair[0].alt} parallax={6} />
            <RevealImage src={post.pair[1].src} alt={post.pair[1].alt} parallax={10} delay={0.12} className="post-pair__low" />
          </div>
        ) : null}

        {/* Book line */}
        <section className="pad centred" aria-label="Book" style={{ paddingTop: 140 }}>
          <Reveal className="centred">
            <span className="dot" aria-hidden="true">( . )</span>
            <p style={{ margin: 0, fontSize: 28, lineHeight: 1.2 }}>Try it at the bar or at the table.</p>
            <div className="post-actions">
              <ReserveButton label="Book a table" />
              <Link href="/menu/" className="ul">See the menu</Link>
            </div>
          </Reveal>
        </section>
      </article>

      {/* Keep reading */}
      <section className="pad" aria-labelledby="next-h" style={{ padding: "160px var(--gutter)" }}>
        <div className="post-next__head">
          <h2 id="next-h" className="cap" style={{ margin: 0, fontWeight: 400 }}>Keep reading</h2>
          <Link href="/journal/" className="ul" style={{ fontSize: 15 }}>All posts</Link>
        </div>
        <div className="journal-grid">
          {morePosts(post.slug).map((p, i) => (
            <JournalCard key={p.slug} post={p} ratio="3 / 2" dek={false} delay={i * 0.08} />
          ))}
        </div>
      </section>
    </>
  );
}
