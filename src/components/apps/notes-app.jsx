"use client";

import { AppWindow } from "@/components/os/window";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";

/**
 * Blogs as a Windows 11 reading app: the date-grouped post list on Mica
 * on the left, the article on the content layer to the right. Selecting
 * a post opens it in place and keeps the URL on it.
 */
export function NotesApp({ posts, initialSlug }) {
  const [selected, setSelected] = useState(
    initialSlug ?? posts[0]?.slug ?? null,
  );
  const [query, setQuery] = useState("");

  const shown = posts.filter((post) => {
    if (!query) return true;
    const haystack =
      `${post.metadata.title} ${post.metadata.summary ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const groups = groupByDate(shown);
  const open = posts.find((post) => post.slug === selected) ?? shown[0];

  return (
    <AppWindow title="Blogs" icon="blogs">
      {/* The list */}
      <div className="flex w-[320px] shrink-0 flex-col">
        <div className="px-3 pt-1">
          <label className="flex h-8 items-center gap-2 rounded-[4px] border-b border-white/40 bg-white/[0.06] px-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)] focus-within:border-b-2 focus-within:border-tint focus-within:bg-[#1c1c1c]">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search posts"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-2"
            />
            <SearchGlyph />
          </label>
        </div>

        <div className="scroll-area mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {groups.map(({ label, items }) => (
            <section key={label}>
              <h3 className="px-3 pb-1 pt-4 text-[12px] font-semibold text-ink-2">
                {label}
              </h3>
              <ul className="space-y-0.5">
                {items.map((post) => {
                  const active = open?.slug === post.slug;
                  return (
                    <li key={post.slug}>
                      <Link
                        href={`/blogs/${post.slug}`}
                        onClick={(event) => {
                          event.preventDefault();
                          setSelected(post.slug);
                          // Keep the URL on the post being read.
                          window.history.replaceState(null, "", `/blogs/${post.slug}`);
                        }}
                        className={cn(
                          "relative block rounded-[4px] px-3 py-2 transition-colors",
                          active ? "bg-white/[0.06]" : "hover:bg-white/[0.04]",
                        )}
                      >
                        {active && (
                          <span aria-hidden className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-tint" />
                        )}
                        <span className="block truncate text-[14px] font-semibold">
                          {post.metadata.title}
                        </span>
                        <span className="mt-0.5 flex gap-2 text-[12px] text-ink-2">
                          <span className="shrink-0">
                            {shortDate(post.metadata.publishedAt)}
                          </span>
                          <span className="truncate">{snippet(post)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {shown.length === 0 && (
            <p className="px-3 pt-6 text-center text-[13px] text-ink-2">
              No posts match “{query}”.
            </p>
          )}
        </div>
      </div>

      {/* The post itself, on the content layer */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-tl-lg border-l border-t border-white/[0.06] bg-[#272727]">
        {open ? (
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-[720px] px-10 pb-20 pt-10">
              <p className="text-[12px] text-ink-2">
                {longDate(open.metadata.publishedAt)}
              </p>
              <h1 className="mt-2 text-[28px] font-semibold leading-9">
                {open.metadata.title}
              </h1>
              <article
                className="prose prose-invert mt-6 max-w-none prose-headings:font-semibold prose-a:text-tint prose-img:rounded-lg"
                dangerouslySetInnerHTML={{ __html: open.source }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-subhead text-ink-2">
            Select a post
          </div>
        )}
      </div>
    </AppWindow>
  );
}

/* --- list helpers ------------------------------------------------- */

/** List buckets: recent windows, then months, then years. */
function groupByDate(posts) {
  const now = new Date();
  const groups = [];
  for (const post of posts) {
    const date = new Date(post.metadata.publishedAt);
    const days = (now - date) / 86400000;
    let label;
    if (days < 7) label = "Previous 7 Days";
    else if (days < 30) label = "Previous 30 Days";
    else if (date.getFullYear() === now.getFullYear())
      label = date.toLocaleDateString("en-US", { month: "long" });
    else label = String(date.getFullYear());

    const group = groups.find((entry) => entry.label === label);
    if (group) group.items.push(post);
    else groups.push({ label, items: [post] });
  }
  return groups;
}

const shortDate = (value) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });

const longDate = (value) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const snippet = (post) =>
  post.metadata.summary ??
  post.source
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);

/* --- chrome ------------------------------------------------------- */

function SearchGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-none stroke-ink-2" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </svg>
  );
}
