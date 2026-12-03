import Link from "next/link";
import { formatDate, type Post } from "@/lib/journal";
import { Reveal, RevealImage } from "./Reveal";

/** One post in a grid: photo, category and date, title, dek. The whole card is the link. */
export default function JournalCard({
  post,
  ratio = "4 / 5",
  delay = 0,
  dek = true,
}: {
  post: Post;
  ratio?: string;
  delay?: number;
  dek?: boolean;
}) {
  return (
    <Link href={`/journal/${post.slug}/`} className="jcard">
      <RevealImage src={post.img} alt="" ratio={ratio} delay={delay} />
      <Reveal delay={delay + 0.1} className="jcard__text">
        <span className="jcard__meta">
          {post.label} · <time dateTime={post.date}>{formatDate(post.date)}</time>
        </span>
        <h3 className="jcard__title">{post.title}</h3>
        {dek ? <p className="jcard__dek">{post.dek}</p> : null}
      </Reveal>
    </Link>
  );
}
