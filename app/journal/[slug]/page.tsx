import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JournalCard from "@/components/JournalCard";
import { ReserveButton } from "@/components/ReserveButton";
import { Reveal, RevealImage, Words } from "@/components/Reveal";
import { type Block, formatDate, getPost, morePosts, posts } from "@/lib/journal";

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
              {post.label} · <time dateTime={post.date}>{formatDate(post.date)}</time>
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

        {/* Body, with "Filed under" (or, for press, the publication) in the margin */}
        <div className="pad grid12" style={{ paddingTop: 96 }}>
          <Reveal style={{ gridColumn: "1 / span 3" }} className="post-aside">
            <span className="cap muted">{post.kind === "press" ? "Featured in" : "Filed under"}</span>
            <span>{post.label}</span>
          </Reveal>
          <Reveal delay={0.1} style={{ gridColumn: "4 / span 6" }} className="post-body">
            {groupLists(post.body).map((b, i) =>
              Array.isArray(b) ? (
                b[0].list === "number" ? (
                  <ol key={i} className="post-list">{b.map((li, j) => <li key={j}>{li.text}</li>)}</ol>
                ) : (
                  <ul key={i} className="post-list">{b.map((li, j) => <li key={j}>{li.text}</li>)}</ul>
                )
              ) : (
                <BodyBlock key={i} block={b} />
              ),
            )}
            {post.link ? (
              <p>
                <a href={post.link.href} className="ul" target="_blank" rel="noopener noreferrer">
                  {post.link.text} <span aria-hidden="true">↗</span>
                </a>
              </p>
            ) : null}
          </Reveal>
        </div>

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

type ListItem = Extract<Block, { t: "li" }>;

/** Runs of list items of the same kind become one list; everything else stays a block. */
function groupLists(body: Block[]): (Block | ListItem[])[] {
  const out: (Block | ListItem[])[] = [];
  for (const b of body) {
    const last = out[out.length - 1];
    if (b.t !== "li") out.push(b);
    else if (Array.isArray(last) && last[0].list === b.list) last.push(b);
    else out.push([b]);
  }
  return out;
}

/** One block of a post's text, as the CMS stores it (lib/journal.ts). */
function BodyBlock({ block: b }: { block: Block }) {
  switch (b.t) {
    case "p":
      return <p>{b.text}</p>;
    case "h":
      return <h2 className="post-sub">{b.text}</h2>;
    case "li":
      return null; // grouped into <ul>/<ol> by groupLists
    case "pull":
      return (
        <p className="post-pull">
          <span className="pdot" aria-hidden="true" style={{ color: "var(--red)" }}>( . )</span> {b.text}
          {b.who ? <span className="post-pull__who muted">{b.who}</span> : null}
        </p>
      );
    case "img":
      return (
        <figure className="post-fig">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, images ship as-is */}
          <img src={b.src} alt={b.alt} width={b.width} height={b.height} loading="lazy" />
          {b.caption ? <figcaption className="muted">{b.caption}</figcaption> : null}
        </figure>
      );
    case "video":
      return (
        <p>
          <a href={`https://www.youtube.com/watch?v=${b.id}`} className="ul" target="_blank" rel="noopener noreferrer">
            {b.title} <span aria-hidden="true">↗</span>
          </a>
        </p>
      );
  }
}
