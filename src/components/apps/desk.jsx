import Link from "next/link";

/**
 * The phone's Blogs screen: a grid of markdown documents that open the
 * article directly. The Mac renders the Notes app instead (notes-app.jsx).
 */
export function Desk({ posts }) {
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-7 lg:hidden">
      {posts.map((post) => (
        <li key={post.slug} className="flex justify-center">
          <Link
            href={`/blogs/${post.slug}`}
            className="group flex w-[110px] flex-col items-center gap-2 text-center"
          >
            <DocGlyph />
            <DocName post={post} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function DocGlyph() {
  return (
    <span className="card flex h-[86px] w-[68px] flex-col justify-between rounded-lg p-2.5 transition-transform duration-200 group-hover:-translate-y-1 group-active:scale-95">
      <span className="space-y-[3px]">
        {[100, 78, 92, 60, 84, 50].map((width, index) => (
          <span
            key={index}
            style={{ width: `${width}%` }}
            className="block h-[2px] rounded-full bg-ink/15"
          />
        ))}
      </span>
      <span className="font-mono text-[8px] uppercase tracking-wider text-ink-2">
        md
      </span>
    </span>
  );
}

function DocName({ post }) {
  return (
    <span className="ios-label line-clamp-2 rounded px-1 font-mono text-[11px] leading-tight text-ink/80 group-hover:bg-[#0a6cff] group-hover:text-white lg:text-white">
      {post.slug}.md
    </span>
  );
}
