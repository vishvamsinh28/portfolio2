import { Glyph } from "@/components/os/system-icons";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

/**
 * The phone's Blogs screen: a Material 3 list of posts, each opening the
 * article directly. The desktop renders the Blogs window (notes-app.jsx).
 */
export function Desk({ posts }) {
  return (
    <ul className="card divide-y divide-line/60 overflow-hidden lg:hidden">
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            href={`/blogs/${post.slug}`}
            className="flex items-center gap-4 px-4 py-3.5 transition-colors active:bg-white/[0.08]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tint-container text-on-tint-container">
              <Glyph name="blogs" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-body text-ink">{post.metadata.title}</span>
              <span className="mt-0.5 block text-subhead text-ink-2">
                {formatDate(post.metadata.publishedAt)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
