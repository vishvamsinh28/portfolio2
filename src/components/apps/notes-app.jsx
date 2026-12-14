"use client";

import { useFullscreenApp } from "@/components/os/use-fullscreen-app";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Blogs as Apple Notes, fullscreen on the Mac. Three panes: folders with the
 * traffic lights, the date-grouped notes list, and the article itself — a
 * note opens right in the third pane, no window in between. The dock stays
 * hidden while it's open.
 */
export function NotesApp({ posts, initialSlug }) {
  const router = useRouter();
  const [selected, setSelected] = useState(
    initialSlug ?? posts[0]?.slug ?? null,
  );
  const [query, setQuery] = useState("");

  useFullscreenApp();

  const shown = posts.filter((post) => {
    if (!query) return true;
    const haystack =
      `${post.metadata.title} ${post.metadata.summary ?? ""}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const groups = groupByDate(shown);
  const open = posts.find((post) => post.slug === selected) ?? shown[0];

  return (
    <div className="fixed inset-0 z-[60] hidden bg-[#1e1e20] text-ink lg:flex">
      {/* Folders */}
      <aside className="flex w-56 shrink-0 flex-col border-r border-black/40 bg-[#19191b] px-3 pb-4">
        <div className="flex h-11 shrink-0 items-center gap-2 px-1">
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Close Notes"
            className="size-3 rounded-full bg-[#ff5f57] transition-transform hover:scale-110"
          />
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Minimize Notes"
            className="size-3 rounded-full bg-[#febc2e] transition-transform hover:scale-110"
          />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>

        <p className="mt-3 px-2 text-cap2 font-semibold text-ink-2/70">
          iCloud
        </p>
        <nav className="mt-1 space-y-0.5">
          <FolderRow label="All iCloud" count={posts.length} active />
          <FolderRow label="Notes" count={posts.length} />
          <FolderRow label="Quick Notes" count={0} />
        </nav>
      </aside>

      {/* Notes list */}
      <div className="flex w-[300px] shrink-0 flex-col border-r border-black/40 bg-[#1c1c1e]">
        <div className="flex h-11 shrink-0 items-center justify-between px-4 pt-1.5">
          <span className="leading-tight">
            <span className="block text-subhead font-bold">All iCloud</span>
            <span className="block text-cap2 text-ink-2">
              {posts.length} notes
            </span>
          </span>
          <ComposeGlyph />
        </div>

        <label className="mx-3 mt-2 flex items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 py-1.5">
          <SearchGlyph />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-foot text-ink outline-none placeholder:text-ink-2"
          />
        </label>

        <div className="scroll-area mt-2 min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {groups.map(({ label, items }) => (
            <section key={label}>
              <h3 className="border-b border-white/[0.08] px-1 pb-1.5 pt-3 text-subhead font-bold">
                {label}
              </h3>
              <ul className="mt-1 space-y-0.5">
                {items.map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={`/blogs/${post.slug}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setSelected(post.slug);
                        // Keep the URL on the note being read.
                        window.history.replaceState(
                          null,
                          "",
                          `/blogs/${post.slug}`,
                        );
                      }}
                      className={cn(
                        "block rounded-lg px-3 py-2 transition-colors",
                        open?.slug === post.slug
                          ? "bg-[#5d4c17]"
                          : "hover:bg-white/[0.05]",
                      )}
                    >
                      <span className="block truncate text-subhead font-bold">
                        {post.metadata.title}
                      </span>
                      <span className="mt-0.5 flex gap-2 text-foot text-ink-2">
                        <span className="shrink-0">
                          {shortDate(post.metadata.publishedAt)}
                        </span>
                        <span className="truncate">{snippet(post)}</span>
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-foot text-ink-2">
                        <FolderGlyph className="size-3 text-ink-2" />
                        Notes
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {shown.length === 0 && (
            <p className="px-1 pt-6 text-center text-foot text-ink-2">
              No notes match “{query}”.
            </p>
          )}
        </div>
      </div>

      {/* The note itself */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#1e1e20]">
        <div className="flex h-11 shrink-0 items-center justify-end gap-5 px-5 pt-1.5 text-ink-2">
          <TypeGlyph />
          <ChecklistGlyph />
          <TableGlyph />
          <ClipGlyph />
        </div>

        {open ? (
          <div className="scroll-area min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto max-w-[700px] px-8 pb-20 pt-2">
              <p className="text-center text-foot text-ink-2">
                {longDate(open.metadata.publishedAt)}
              </p>
              <h1 className="mt-5 text-[27px] font-bold leading-tight tracking-[-0.02em]">
                {open.metadata.title}
              </h1>
              <article
                className="prose prose-invert mt-5 max-w-none prose-headings:tracking-[-0.02em] prose-a:text-tint prose-img:rounded-xl"
                dangerouslySetInnerHTML={{ __html: open.source }}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center text-subhead text-ink-2">
            Select a note
          </div>
        )}
      </div>
    </div>
  );
}

/* --- list helpers ------------------------------------------------- */

/** Apple's list buckets: recent windows, then months, then years. */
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

function FolderRow({ label, count, active = false }) {
  return (
    <button
      type="button"
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-subhead",
        active ? "bg-white/[0.09] font-medium" : "hover:bg-white/[0.05]",
      )}
    >
      <FolderGlyph className="size-4 text-[#e7c64f]" />
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      <span className="text-foot text-ink-2">{count}</span>
    </button>
  );
}

function FolderGlyph({ className }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn("shrink-0 fill-none stroke-current", className)}
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d="M1.8 4.2c0-.7.5-1.2 1.2-1.2h3l1.4 1.6h5.6c.7 0 1.2.5 1.2 1.2v6c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2z" />
    </svg>
  );
}

const toolGlyph = "size-[17px] shrink-0 fill-none stroke-current";

function ComposeGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={cn(toolGlyph, "text-ink-2")} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 3H4.2C3 3 2.5 3.5 2.5 4.7v9.1c0 1.2.5 1.7 1.7 1.7h9.1c1.2 0 1.7-.5 1.7-1.7V10" />
      <path d="m12.6 2.9 2.5 2.5L9 11.5l-3.2.7.7-3.2z" />
    </svg>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-none stroke-ink-2" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </svg>
  );
}

function TypeGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={toolGlyph} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 14 4-10 4 10M4.2 11h5.6" />
      <path d="M15 8.5V14m0-3.7c-.5-1-2.8-1.2-2.8.7 0 1.9 2.3 1.7 2.8.7" />
    </svg>
  );
}

function ChecklistGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={toolGlyph} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="4.5" cy="5" r="2.2" />
      <path d="m3.6 5 .7.7L5.5 4.4M9.5 5H15M9.5 12.5H15" />
      <circle cx="4.5" cy="12.5" r="2.2" />
    </svg>
  );
}

function TableGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={toolGlyph} strokeWidth="1.4">
      <rect x="2.5" y="3.5" width="13" height="11" rx="1.5" />
      <path d="M2.5 8h13M9 3.5v11" />
    </svg>
  );
}

function ClipGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={toolGlyph} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="m14.5 8.6-5.3 5.3a3.4 3.4 0 0 1-4.8-4.8l5.7-5.7a2.3 2.3 0 0 1 3.2 3.2l-5.6 5.6a1.1 1.1 0 0 1-1.6-1.6l5-5" />
    </svg>
  );
}
