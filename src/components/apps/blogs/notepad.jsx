"use client";

import { plainText } from "@/components/apps/blogs/blog-utils";
import { AppWindow } from "@/components/os/window";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

const ZOOMS = [80, 90, 100, 110, 125, 150];

/**
 * Blogs as Windows 11 Notepad: every post is a tab in the title bar, with
 * the File / Edit / View menus, the formatting strip and the status bar.
 * Switching tabs keeps the URL on the post being read.
 */
export function Notepad({ posts, initialSlug }) {
  const [tabs, setTabs] = useState(posts.map((post) => post.slug));
  const [selected, setSelected] = useState(initialSlug ?? posts[0]?.slug ?? null);
  const [menu, setMenu] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [wrap, setWrap] = useState(true);
  const articleRef = useRef(null);
  const scrollRef = useRef(null);

  const open = posts.find((post) => post.slug === selected);
  const closed = posts.filter((post) => !tabs.includes(post.slug));

  const show = (slug) => {
    setTabs((list) => (list.includes(slug) ? list : [...list, slug]));
    setSelected(slug);
    window.history.replaceState(null, "", `/blogs/${slug}`);
    scrollRef.current?.scrollTo(0, 0);
  };

  const closeTab = (slug) => {
    const rest = tabs.filter((tab) => tab !== slug);
    if (rest.length === 0) return;
    setTabs(rest);
    if (slug === selected) show(rest[Math.max(0, tabs.indexOf(slug) - 1)]);
  };

  const step = (direction) =>
    setZoom((value) => ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.indexOf(value) + direction))]);

  // Menus close on any outside press or Escape.
  useEffect(() => {
    if (!menu) return;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !event.target.closest("[data-menu]")) {
        setMenu(null);
      }
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [menu]);

  const MENUS = {
    File: [
      ...posts.map((post) => ({ label: `${post.slug}.md`, onSelect: () => show(post.slug), checked: post.slug === selected })),
      { divider: true },
      { label: "Close tab", hint: "Ctrl+W", onSelect: () => closeTab(selected), disabled: tabs.length < 2 },
    ],
    Edit: [
      {
        label: "Select all",
        hint: "Ctrl+A",
        onSelect: () => window.getSelection()?.selectAllChildren(articleRef.current),
      },
      {
        label: "Copy link to post",
        onSelect: () => navigator.clipboard?.writeText(window.location.href),
      },
    ],
    View: [
      { label: "Zoom in", hint: "Ctrl+Plus", onSelect: () => step(1), disabled: zoom === ZOOMS.at(-1) },
      { label: "Zoom out", hint: "Ctrl+Minus", onSelect: () => step(-1), disabled: zoom === ZOOMS[0] },
      { label: "Restore default zoom", hint: "Ctrl+0", onSelect: () => setZoom(100) },
      { divider: true },
      { label: "Word wrap", onSelect: () => setWrap(!wrap), checked: wrap },
    ],
  };

  const tabStrip = (
    <div className="ml-3 flex h-full min-w-0 flex-1 items-end gap-0.5 pr-10">
      {tabs.map((slug) => {
        const active = slug === selected;
        return (
          <div
            key={slug}
            className={cn(
              "group relative flex h-[34px] min-w-0 max-w-[240px] flex-1 items-center rounded-t-lg pl-3 pr-1 text-[12px] transition-colors",
              active ? "bg-[#272727] text-white" : "text-white/70 hover:bg-white/[0.05]",
            )}
          >
            <button type="button" onClick={() => show(slug)} className="min-w-0 flex-1 truncate text-left">
              {slug}.md
            </button>
            <button
              type="button"
              aria-label={`Close ${slug}.md`}
              onClick={() => closeTab(slug)}
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-[4px] hover:bg-white/10",
                !active && "opacity-0 group-hover:opacity-100",
                tabs.length < 2 && "invisible",
              )}
            >
              <svg viewBox="0 0 10 10" className="size-2 fill-none stroke-current" strokeWidth="1.1">
                <path d="m1 1 8 8M9 1 1 9" />
              </svg>
            </button>
          </div>
        );
      })}
      {closed.length > 0 && (
        <button
          type="button"
          aria-label="Open next post"
          onClick={() => show(closed[0].slug)}
          className="mb-[3px] flex size-7 shrink-0 items-center justify-center rounded-[4px] text-white/80 hover:bg-white/[0.06]"
        >
          <svg viewBox="0 0 12 12" className="size-3 fill-none stroke-current" strokeWidth="1.1">
            <path d="M6 1v10M1 6h10" />
          </svg>
        </button>
      )}
    </div>
  );

  return (
    <AppWindow title="Blogs" icon="blogs" bar={tabStrip} barClassName="h-10">
      <div className="flex min-w-0 flex-1 flex-col bg-[#272727]">
        {/* Menu bar and formatting strip */}
        <div className="flex h-10 shrink-0 items-center border-b border-white/[0.06] px-1 text-[13px]">
          {Object.entries(MENUS).map(([name, items]) => (
            <div key={name} data-menu className="relative">
              <button
                type="button"
                onClick={() => setMenu(menu === name ? null : name)}
                onPointerEnter={() => menu && setMenu(name)}
                className={cn(
                  "h-8 rounded-[4px] px-3 text-white/90 hover:bg-white/[0.06]",
                  menu === name && "bg-white/[0.06]",
                )}
              >
                {name}
              </button>
              {menu === name && (
                <ul className="flyout-in absolute left-0 top-9 z-30 w-[280px] rounded-lg border border-white/[0.08] bg-[#2c2c2c] p-1 shadow-[0_8px_24px_rgba(0,0,0,.45)]">
                  {items.map((item, index) =>
                    item.divider ? (
                      <li key={index} className="my-1 h-px bg-white/[0.08]" />
                    ) : (
                      <li key={item.label}>
                        <button
                          type="button"
                          disabled={item.disabled}
                          onClick={() => {
                            item.onSelect();
                            setMenu(null);
                          }}
                          className="flex h-8 w-full items-center gap-2 rounded-[4px] pl-2 pr-3 text-left hover:bg-white/[0.06] disabled:text-white/35 disabled:hover:bg-transparent"
                        >
                          <span className="w-4 text-center text-[11px]">{item.checked ? "✓" : ""}</span>
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                          {item.hint && <span className="text-[12px] text-white/50">{item.hint}</span>}
                        </button>
                      </li>
                    ),
                  )}
                </ul>
              )}
            </div>
          ))}

          <span aria-hidden className="mx-2 h-5 w-px bg-white/10" />
          <span aria-hidden className="flex items-center gap-1 text-white/85">
            <span className="flex h-8 items-center gap-1.5 rounded-[4px] px-2">
              <b className="font-semibold">H1</b>
              <Caret />
            </span>
            <span className="flex h-8 items-center gap-1.5 rounded-[4px] px-2">
              <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.2" strokeLinecap="round">
                <path d="M6 4h8M6 8h8M6 12h8" />
                <circle cx="2.500" cy="4" r=".8" fill="currentColor" />
                <circle cx="2.500" cy="8" r=".8" fill="currentColor" />
                <circle cx="2.500" cy="12" r=".8" fill="currentColor" />
              </svg>
              <Caret />
            </span>
            <span className="flex size-8 items-center justify-center font-semibold">B</span>
            <span className="flex size-8 items-center justify-center font-serif italic">I</span>
            <span className="flex size-8 items-center justify-center">
              <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.2" strokeLinecap="round">
                <path d="M6.500 9.500a3 3 0 0 0 4.200 0l2-2a3 3 0 0 0-4.200-4.200l-.7.7M9.500 6.500a3 3 0 0 0-4.200 0l-2 2a3 3 0 0 0 4.200 4.200l.7-.7" />
              </svg>
            </span>
          </span>

          <span aria-hidden className="ml-auto flex size-8 items-center justify-center text-white/85">
            <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.1">
              <circle cx="8" cy="8" r="2.200" />
              <path d="M8 1.500l1 1.800 2-.5.6 2 2 .6-.5 2 1.400 1.600-1.400 1.500.5 2-2 .6-.6 2-2-.5-1 1.800-1-1.800-2 .5-.6-2-2-.6.5-2L1.500 9l1.400-1.600-.5-2 2-.6.6-2 2 .5z" strokeLinejoin="round" />
            </svg>
          </span>
        </div>

        {/* The document */}
        <div ref={scrollRef} className={cn("scroll-area min-h-0 flex-1 overflow-y-auto", !wrap && "overflow-x-auto")}>
          {open && (
            <div
              key={open.slug}
              ref={articleRef}
              style={{ fontSize: `${(15 * zoom) / 100}px` }}
              className={cn("doc-in px-5 pb-16 pt-4", wrap ? "max-w-[920px]" : "w-max min-w-full")}
            >
              <h1 className="notepad-font text-[1.9em] font-semibold leading-tight text-white">
                {open.metadata.title}
              </h1>
              <article
                className={cn(
                  "notepad-font prose prose-invert mt-4 max-w-none text-[1em] leading-[1.65] text-white/90 prose-headings:font-semibold prose-a:text-tint prose-img:max-w-[640px] prose-img:rounded-[4px]",
                  !wrap && "prose-p:whitespace-nowrap",
                )}
                dangerouslySetInnerHTML={{ __html: open.source }}
              />
            </div>
          )}
        </div>

        {/* Status bar */}
        <footer className="flex h-8 shrink-0 items-center border-t border-white/[0.06] px-4 text-[12px] text-white/80">
          <span className="w-36">Ln 1, Col 1</span>
          <span className="border-l border-white/10 pl-4">
            {open ? plainText(open).length.toLocaleString("en-US") : 0} characters
          </span>
          <span className="ml-auto w-20 border-l border-white/10 pl-4">Markdown</span>
          <span className="w-16 border-l border-white/10 pl-4 tabular-nums">{zoom}%</span>
          <span className="w-32 border-l border-white/10 pl-4">Windows (CRLF)</span>
          <span className="border-l border-white/10 pl-4">UTF-8</span>
        </footer>
      </div>
    </AppWindow>
  );
}

function Caret() {
  return (
    <svg viewBox="0 0 10 6" className="h-1.5 w-2.5 fill-none stroke-current" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m1 1 4 4 4-4" />
    </svg>
  );
}
