"use client";

import { coverOf, plainText, shortDate } from "@/components/apps/blogs/blog-utils";
import { MIcon } from "@/components/os/m-icons";
import { sharePage, useSnackbar } from "@/components/os/snackbar";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

/* Pinned notes, remembered on this device like Keep's own. */
const PIN_KEY = "keep-pinned";

function usePinned() {
  const [pinned, setPinned] = useState([]);
  useEffect(() => {
    try {
      setPinned(JSON.parse(localStorage.getItem(PIN_KEY)) ?? []);
    } catch {}
  }, []);
  const save = (next) => {
    setPinned(next);
    try {
      localStorage.setItem(PIN_KEY, JSON.stringify(next));
    } catch {}
  };
  return [pinned, save];
}

/* Google Keep's dark note colours; `null` is the default outlined note. */
const NOTE_COLORS = [null, "#284255", "#264d3b", "#472e5b", "#6c394f", "#4b443a"];

/**
 * The phone's Blogs screen as Google Keep: a search bar, a two-column wall
 * of notes (one per post) and the bottom bar with its raised "+" button.
 */
export function KeepNotes({ posts }) {
  const [query, setQuery] = useState("");
  const [grid, setGrid] = useState(true);
  const pinned = usePinned()[0];

  const shown = posts.filter((post) =>
    `${post.metadata.title} ${plainText(post)}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="lg:hidden">
      <div className="fixed inset-x-0 top-0 z-40 bg-paper px-4 pb-2 pt-12">
        <label className="flex h-12 items-center gap-1 rounded-full bg-surface-2 pl-1 pr-2">
          <Link
            href="/"
            aria-label="Back to home"
            className="m3-state flex size-10 shrink-0 items-center justify-center rounded-full text-ink"
          >
            <MIcon name="back" />
          </Link>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your notes"
            className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-2"
          />
          <button
            type="button"
            aria-label={grid ? "Single-column view" : "Multi-column view"}
            onClick={() => setGrid(!grid)}
            className="m3-state flex size-10 shrink-0 items-center justify-center rounded-full text-ink-2"
          >
            <MIcon name={grid ? "agenda" : "apps"} className="size-[22px]" />
          </button>
          <Image
            src={DATA.avatarUrl}
            alt=""
            width={64}
            height={64}
            className="size-8 shrink-0 rounded-full object-cover"
          />
        </label>
      </div>

      <div className="screen-enter pb-16 pt-11">
        {[
          ["Pinned", shown.filter((post) => pinned.includes(post.slug))],
          ["Others", shown.filter((post) => !pinned.includes(post.slug))],
        ].map(([label, group]) =>
          group.length === 0 ? null : (
            <section key={label}>
              {/* Keep labels the groups only once a note is pinned. */}
              {pinned.length > 0 && (
                <h2 className="px-3 pb-2 pt-3 text-cap2 font-medium uppercase tracking-wider text-ink-2">{label}</h2>
              )}
              <div className={grid ? "columns-2 gap-2" : "space-y-2"}>
                {group.map((post) => {
                  const color = NOTE_COLORS[posts.indexOf(post) % NOTE_COLORS.length];
                  const cover = coverOf(post);
                  return (
                    <Link
                      key={post.slug}
                      href={`/blogs/${post.slug}`}
                      style={color ? { backgroundColor: color } : undefined}
                      className={cn(
                        "mb-2 block break-inside-avoid overflow-hidden rounded-xl transition-transform duration-150 active:scale-[0.98]",
                        !color && "border border-line",
                      )}
                    >
                      {cover && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt="" loading="lazy" className="max-h-44 w-full object-cover" />
                      )}
                      <div className="p-3">
                        <h2 className="text-body font-medium leading-snug text-ink">{post.metadata.title}</h2>
                        <p className={cn("mt-2 text-subhead text-ink/80", grid ? "line-clamp-[7]" : "line-clamp-3")}>
                          {plainText(post).slice(0, 260)}
                        </p>
                        <span className="mt-3 inline-flex h-6 items-center rounded-full bg-white/[0.12] px-2.5 text-cap2 text-ink/90">
                          {shortDate(post.metadata.publishedAt)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ),
        )}
      </div>
      {shown.length === 0 && (
        <p className="pt-24 text-center text-subhead text-ink-2">No matching notes</p>
      )}

      {/* Bottom bar: note types on the left, the "+" notched into the right. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-start bg-surface-2 px-2 pt-1">
        {/* Each kind of new note is, here, an idea for a post. */}
        <span className="flex text-ink-2">
          {[
            ["checkbox", "New list"],
            ["brush", "New drawing"],
            ["mic", "New voice note"],
            ["image", "New note with image"],
          ].map(([icon, label]) => (
            <Link
              key={icon}
              href="/mail?compose=Blog%20idea"
              aria-label={label}
              className="m3-state flex size-11 items-center justify-center rounded-full"
            >
              <MIcon name={icon} className="size-[22px]" />
            </Link>
          ))}
        </span>
        <Link
          href="/mail?compose=Blog%20idea"
          aria-label="Suggest a post"
          className="absolute -top-7 right-5 flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-tint shadow-[0_0_0_6px_hsl(var(--paper)),0_6px_14px_rgba(0,0,0,.5)] transition-transform active:scale-95"
        >
          <MIcon name="add" className="size-8" />
        </Link>
      </div>
    </div>
  );
}

/** One post, opened as a Keep note: action bar, body, "Edited" footer. */
export function KeepNote({ post }) {
  const [pinnedSlugs, setPinnedSlugs] = usePinned();
  const pinned = pinnedSlugs.includes(post.slug);
  const setPinned = (on) =>
    setPinnedSlugs(on ? [...pinnedSlugs, post.slug] : pinnedSlugs.filter((slug) => slug !== post.slug));
  const [snackbar, show] = useSnackbar();

  return (
    <div className="lg:hidden">
      <div className="fixed inset-x-0 top-0 z-40 flex h-[100px] items-end bg-paper px-1 pb-1">
        <Link
          href="/blogs"
          aria-label="Back to Blogs"
          className="m3-state flex size-12 items-center justify-center rounded-full text-ink"
        >
          <MIcon name="back" />
        </Link>
        <button
          type="button"
          aria-label={pinned ? "Unpin" : "Pin"}
          aria-pressed={pinned}
          onClick={() => {
            setPinned(!pinned);
            show(pinned ? "Note unpinned" : "Note pinned");
          }}
          className={cn(
            "m3-state ml-auto flex size-12 items-center justify-center rounded-full",
            pinned ? "text-tint" : "text-ink-2",
          )}
        >
          <MIcon name="pin" className="size-[22px]" />
        </button>
      </div>

      <div className="screen-enter mx-auto max-w-2xl px-1 pb-10 pt-10">
        <h1 className="text-[24px] font-normal leading-8">{post.metadata.title}</h1>
        <article
          className="prose prose-invert mt-5 max-w-none prose-headings:font-medium prose-a:text-tint prose-img:rounded-xl"
          dangerouslySetInnerHTML={{ __html: post.source }}
        />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex h-[60px] items-start bg-paper px-1 text-ink-2">
        <span aria-hidden className="size-12" />
        <span className="flex h-12 flex-1 items-center justify-center text-cap1">
          Edited {shortDate(post.metadata.publishedAt)}
        </span>
        <button
          type="button"
          aria-label="Share"
          onClick={() => sharePage({ title: post.metadata.title, path: `/blogs/${post.slug}` }, show)}
          className="m3-state flex size-12 items-center justify-center rounded-full"
        >
          <MIcon name="more" className="size-[22px]" />
        </button>
      </div>
      {snackbar}
    </div>
  );
}
