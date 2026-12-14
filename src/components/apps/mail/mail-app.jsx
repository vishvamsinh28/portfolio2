"use client";

import { MIcon } from "@/components/os/m-icons";
import { AppWindow } from "@/components/os/window";
import { mailDate } from "@/data/mail";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Mail, laid out like Gmail: an inbox of notes from the site's owner, a
 * message view, and a compose sheet whose Send hands the draft to the
 * visitor's own mail app (there is no server here to send it).
 *
 * One state, two layouts: the phone app and the desktop window.
 */
export function MailApp({ inbox }) {
  const [messages, setMessages] = useState(inbox);
  const [folder, setFolder] = useState("inbox"); // inbox | starred
  const [openId, setOpenId] = useState(null);
  const [draft, setDraft] = useState(null); // null | { subject, body }
  const [query, setQuery] = useState("");

  // Other apps link here with ?compose=<subject> to start a draft.
  useEffect(() => {
    const subject = new URLSearchParams(window.location.search).get("compose");
    if (subject !== null) {
      setDraft({ subject, body: "" });
      window.history.replaceState(null, "", "/mail");
    }
  }, []);

  const patch = (id, change) =>
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, ...change } : m)));

  const mail = {
    folder,
    setFolder: (next) => {
      setFolder(next);
      setOpenId(null);
    },
    query,
    setQuery,
    unread: messages.filter((m) => m.unread).length,
    list: messages.filter((m) => {
      if (folder === "starred" && !m.starred) return false;
      if (!query) return true;
      return `${m.subject} ${m.snippet}`.toLowerCase().includes(query.toLowerCase());
    }),
    open: messages.find((m) => m.id === openId) ?? null,
    read: (id) => {
      patch(id, { unread: false });
      setOpenId(id);
    },
    back: () => setOpenId(null),
    star: (id) => patch(id, { starred: !messages.find((m) => m.id === id)?.starred }),
    markUnread: (id) => {
      patch(id, { unread: true });
      setOpenId(null);
    },
    remove: (id) => {
      setMessages((list) => list.filter((m) => m.id !== id));
      setOpenId(null);
    },
    compose: (subject = "") => setDraft({ subject, body: "" }),
    draft,
    setDraft,
    send: () => {
      const params = new URLSearchParams({ subject: draft.subject, body: draft.body });
      window.location.href = `mailto:${DATA.contact.email}?${params.toString().replace(/\+/g, "%20")}`;
      setDraft(null);
    },
  };

  return (
    <>
      <PhoneMail mail={mail} />
      <AppWindow title="Mail" icon="mail">
        <DesktopMail mail={mail} />
      </AppWindow>
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Shared pieces                                                      */
/* ---------------------------------------------------------------- */

function Avatar({ className }) {
  return (
    <Image
      src={DATA.avatarUrl}
      alt=""
      width={80}
      height={80}
      className={cn("shrink-0 rounded-full object-cover", className)}
    />
  );
}

function IconButton({ name, label, onClick, className }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "m3-state flex size-10 shrink-0 items-center justify-center rounded-full text-ink-2",
        className,
      )}
    >
      <MIcon name={name} className="size-[22px]" />
    </button>
  );
}

function StarButton({ message, mail, className }) {
  return (
    <button
      type="button"
      aria-label={message.starred ? "Remove star" : "Add star"}
      aria-pressed={message.starred}
      onClick={(event) => {
        event.stopPropagation();
        mail.star(message.id);
      }}
      className={cn(
        "m3-state flex size-9 shrink-0 items-center justify-center rounded-full",
        message.starred ? "text-[#f9cb45]" : "text-ink-2",
        className,
      )}
    >
      <MIcon name={message.starred ? "star" : "starOutline"} className="size-5" />
    </button>
  );
}

function Body({ message }) {
  return (
    <div className="space-y-4 text-body leading-6 text-ink">
      {message.body.map((block, index) =>
        block.p ? (
          <p key={index}>{block.p}</p>
        ) : (
          <p key={index} className="flex flex-wrap gap-2 pt-1">
            {block.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                {...(link.external && { target: "_blank", rel: "noopener noreferrer" })}
                className="m3-state inline-flex h-10 items-center gap-2 rounded-full border border-[#8e9099] px-4 text-subhead font-medium text-tint"
              >
                {link.label}
                {link.external && <MIcon name="open" className="size-4" />}
              </Link>
            ))}
          </p>
        ),
      )}
      <p className="text-ink-2">— {DATA.nickname}</p>
    </div>
  );
}

function ComposeFields({ mail, autoFocus }) {
  const { draft, setDraft } = mail;
  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line/70 px-4 text-body">
        <span className="text-ink-2">To</span>
        <span className="flex h-8 items-center gap-2 rounded-full border border-line pl-1 pr-3 text-subhead">
          <Avatar className="size-6" />
          {DATA.name}
        </span>
      </div>
      <input
        value={draft.subject}
        onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
        placeholder="Subject"
        autoFocus={autoFocus}
        className="h-12 shrink-0 border-b border-line/70 bg-transparent px-4 text-body text-ink outline-none placeholder:text-ink-2"
      />
      <textarea
        value={draft.body}
        onChange={(event) => setDraft({ ...draft, body: event.target.value })}
        placeholder="Compose email"
        className="min-h-0 flex-1 resize-none bg-transparent p-4 text-body leading-6 text-ink outline-none placeholder:text-ink-2"
      />
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Phone                                                              */
/* ---------------------------------------------------------------- */

function PhoneMail({ mail }) {
  const { open, draft } = mail;

  return (
    <div className="lg:hidden">
      {/* Search bar */}
      <div className="fixed inset-x-0 top-0 z-40 bg-paper px-4 pb-2 pt-12">
        <label className="flex h-12 items-center gap-1 rounded-full bg-surface-2 pl-1 pr-2">
          <Link
            href="/"
            aria-label="Back to home"
            className="m3-state flex size-10 items-center justify-center rounded-full text-ink"
          >
            <MIcon name="back" />
          </Link>
          <input
            value={mail.query}
            onChange={(event) => mail.setQuery(event.target.value)}
            placeholder="Search in mail"
            className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-2"
          />
          <Avatar className="size-8" />
        </label>
      </div>

      <div className="screen-enter pt-11">
        <div className="flex items-center gap-2 px-1 pb-2">
          {[
            { key: "inbox", label: "Primary" },
            { key: "starred", label: "Starred" },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => mail.setFolder(key)}
              className={cn(
                "m3-state h-8 rounded-lg px-3 text-subhead font-medium",
                mail.folder === key
                  ? "bg-[#3e4759] text-[#dae2f9]"
                  : "border border-line text-ink-2",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <ul className="-mx-4">
          {mail.list.map((message) => (
            <li key={message.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => mail.read(message.id)}
                onKeyDown={(event) => event.key === "Enter" && mail.read(message.id)}
                className="m3-state flex cursor-pointer gap-4 px-4 py-3"
              >
                <Avatar className="mt-0.5 size-10" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className={cn("min-w-0 flex-1 truncate text-body", message.unread ? "font-bold text-ink" : "text-ink")}>
                      {message.from}
                    </span>
                    <span className={cn("shrink-0 text-cap1", message.unread ? "font-bold text-ink" : "text-ink-2")}>
                      {mailDate(message.date)}
                    </span>
                  </div>
                  <p className={cn("truncate text-subhead", message.unread ? "font-bold text-ink" : "text-ink")}>
                    {message.subject}
                  </p>
                  <div className="flex items-start gap-1">
                    <p className="min-w-0 flex-1 truncate text-subhead text-ink-2">{message.snippet}</p>
                    <StarButton message={message} mail={mail} className="-mr-2 -mt-1" />
                  </div>
                </div>
              </div>
            </li>
          ))}
          {mail.list.length === 0 && (
            <li className="px-4 pt-16 text-center text-subhead text-ink-2">
              {mail.query ? `No results for “${mail.query}”` : "Nothing here"}
            </li>
          )}
        </ul>
      </div>

      {/* Compose FAB */}
      <button
        type="button"
        onClick={() => mail.compose()}
        className="fixed bottom-6 right-4 z-30 flex h-14 items-center gap-3 rounded-2xl bg-tint-container pl-4 pr-5 text-subhead font-medium text-on-tint-container shadow-[0_4px_12px_rgba(0,0,0,.45)] transition-transform active:scale-95"
      >
        <MIcon name="edit" />
        Compose
      </button>

      {/* Message view */}
      <AnimatePresence>
        {open && (
          <motion.article
            key={open.id}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
            className="fixed inset-0 z-[45] flex flex-col bg-paper pt-10"
          >
            <header className="flex h-14 shrink-0 items-center px-1">
              <IconButton name="back" label="Back to inbox" onClick={mail.back} className="size-12 text-ink" />
              <span className="flex-1" />
              <IconButton name="archive" label="Archive" onClick={() => mail.remove(open.id)} className="size-12" />
              <IconButton name="trash" label="Delete" onClick={() => mail.remove(open.id)} className="size-12" />
              <IconButton name="mail" label="Mark as unread" onClick={() => mail.markUnread(open.id)} className="size-12" />
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-28">
              <div className="flex items-start gap-2 pt-2">
                <h1 className="min-w-0 flex-1 text-[22px] leading-7">
                  {open.subject}
                  <span className="ml-2 inline-block rounded bg-surface-3 px-1.5 align-middle text-cap2 text-ink-2">
                    Inbox
                  </span>
                </h1>
                <StarButton message={open} mail={mail} />
              </div>

              <div className="mt-5 flex items-center gap-3">
                <Avatar className="size-10" />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="flex items-baseline gap-2">
                    <span className="truncate text-body font-medium">{open.from}</span>
                    <span className="shrink-0 text-cap1 text-ink-2">{mailDate(open.date)}</span>
                  </p>
                  <p className="text-subhead text-ink-2">to me</p>
                </div>
                <IconButton name="reply" label="Reply" onClick={() => mail.compose(`Re: ${open.subject}`)} />
              </div>

              <div className="mt-6">
                <Body message={open} />
              </div>
            </div>

            <div className="absolute inset-x-0 bottom-0 flex gap-3 bg-paper px-4 pb-8 pt-3">
              <button
                type="button"
                onClick={() => mail.compose(`Re: ${open.subject}`)}
                className="m3-state flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-[#8e9099] text-subhead font-medium text-ink"
              >
                <MIcon name="reply" className="size-5" />
                Reply
              </button>
            </div>
          </motion.article>
        )}
      </AnimatePresence>

      {/* Compose */}
      <AnimatePresence>
        {draft && (
          <motion.section
            role="dialog"
            aria-label="Compose"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
            className="fixed inset-0 z-[46] flex flex-col bg-paper pt-10"
          >
            <header className="flex h-14 shrink-0 items-center px-1">
              <IconButton name="close" label="Discard" onClick={() => mail.setDraft(null)} className="size-12 text-ink" />
              <span className="flex-1 text-title2 font-normal">Compose</span>
              <IconButton name="send" label="Send (opens your mail app)" onClick={mail.send} className="size-12 text-tint" />
            </header>
            <ComposeFields mail={mail} autoFocus />
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Desktop                                                            */
/* ---------------------------------------------------------------- */

function DesktopMail({ mail }) {
  const { open, draft } = mail;
  const [narrow, setNarrow] = useState(false);

  return (
    <div className="theme-material relative flex min-w-0 flex-1 flex-col bg-paper text-ink">
      {/* Header: product name and search */}
      <header className="flex h-16 shrink-0 items-center gap-4 px-4">
        <span className="flex w-[232px] items-center gap-3">
          <button
            type="button"
            aria-label="Main menu"
            aria-expanded={!narrow}
            onClick={() => setNarrow(!narrow)}
            className="m3-state flex size-12 items-center justify-center rounded-full text-ink-2"
          >
            <MIcon name="menu" />
          </button>
          <MIcon name="mail" className="size-7 text-tint" />
          <span className="text-[22px] text-ink-2">Mail</span>
        </span>
        <label className="flex h-12 w-full max-w-[720px] items-center gap-3 rounded-full bg-surface-2 px-4 focus-within:bg-surface-3">
          <MIcon name="search" className="text-ink-2" />
          <input
            value={mail.query}
            onChange={(event) => mail.setQuery(event.target.value)}
            placeholder="Search mail"
            className="w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-2"
          />
        </label>
        <Avatar className="ml-auto mr-2 size-9" />
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Navigation */}
        <nav className={cn("shrink-0 overflow-hidden pr-4 transition-[width] duration-200", narrow ? "w-[88px]" : "w-[256px]")}>
          <button
            type="button"
            onClick={() => mail.compose()}
            aria-label="Compose"
            className={cn(
              "ml-2 mt-2 flex h-14 items-center gap-3 whitespace-nowrap rounded-2xl bg-tint-container pl-4 text-subhead font-medium text-on-tint-container transition-shadow hover:shadow-[0_2px_8px_rgba(0,0,0,.5)]",
              narrow ? "pr-4" : "pr-6",
            )}
          >
            <MIcon name="edit" />
            {!narrow && "Compose"}
          </button>

          <ul className="mt-4">
            {[
              { key: "inbox", label: "Inbox", icon: "inbox", count: mail.unread },
              { key: "starred", label: "Starred", icon: "starOutline" },
            ].map(({ key, label, icon, count }) => (
              <li key={key}>
                <button
                  type="button"
                  aria-label={label}
                  onClick={() => mail.setFolder(key)}
                  className={cn(
                    "flex h-8 w-full items-center gap-4 rounded-r-full pl-6 pr-4 text-subhead",
                    narrow && "ml-3 w-12 justify-center rounded-full pl-4 pr-4",
                    mail.folder === key
                      ? "bg-[#3e4759] font-bold text-[#dae2f9]"
                      : "text-ink hover:bg-white/[0.06]",
                  )}
                >
                  <MIcon name={icon} className="size-5" />
                  {!narrow && <span className="flex-1 text-left">{label}</span>}
                  {!narrow && count > 0 && <span className="text-cap1">{count}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Card: list or message */}
        <div className="mb-4 mr-4 flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-surface">
          {open ? (
            <>
              <div className="flex h-12 shrink-0 items-center gap-1 px-3">
                <IconButton name="back" label="Back to inbox" onClick={mail.back} />
                <IconButton name="archive" label="Archive" onClick={() => mail.remove(open.id)} />
                <IconButton name="trash" label="Delete" onClick={() => mail.remove(open.id)} />
                <IconButton name="mail" label="Mark as unread" onClick={() => mail.markUnread(open.id)} />
              </div>
              <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-6 pb-10">
                <h1 className="flex items-center gap-3 pl-14 pt-3 text-[22px] leading-7">
                  {open.subject}
                  <span className="rounded bg-surface-3 px-1.5 text-cap1 text-ink-2">Inbox</span>
                </h1>
                <div className="mt-5 flex items-center gap-4">
                  <Avatar className="size-10" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-subhead">
                      <span className="font-bold">{open.from}</span>{" "}
                      <span className="text-cap1 text-ink-2">&lt;{open.email}&gt;</span>
                    </p>
                    <p className="text-cap1 text-ink-2">to me</p>
                  </div>
                  <span className="text-cap1 text-ink-2">{mailDate(open.date)}</span>
                  <StarButton message={open} mail={mail} />
                  <IconButton name="reply" label="Reply" onClick={() => mail.compose(`Re: ${open.subject}`)} />
                </div>
                <div className="max-w-[720px] pl-14 pt-6">
                  <Body message={open} />
                  <button
                    type="button"
                    onClick={() => mail.compose(`Re: ${open.subject}`)}
                    className="m3-state mt-8 flex h-9 items-center gap-2 rounded-full border border-[#8e9099] px-5 text-subhead font-medium text-ink"
                  >
                    <MIcon name="reply" className="size-5" />
                    Reply
                  </button>
                </div>
              </div>
            </>
          ) : (
            <ul className="scroll-area min-h-0 flex-1 overflow-y-auto">
              {mail.list.map((message) => (
                <li key={message.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => mail.read(message.id)}
                    onKeyDown={(event) => event.key === "Enter" && mail.read(message.id)}
                    className={cn(
                      "flex h-10 cursor-pointer items-center gap-2 border-b border-line/40 pl-3 pr-4 text-subhead hover:relative hover:z-10 hover:shadow-[0_1px_3px_rgba(0,0,0,.6)]",
                      message.unread ? "bg-surface-2 font-bold" : "text-ink-2",
                    )}
                  >
                    <StarButton message={message} mail={mail} />
                    <span className="w-44 shrink-0 truncate text-ink">{message.from}</span>
                    <span className="min-w-0 flex-1 truncate">
                      <span className="text-ink">{message.subject}</span>
                      <span className="font-normal text-ink-2"> - {message.snippet}</span>
                    </span>
                    <span className="shrink-0 pl-4 text-cap1">{mailDate(message.date)}</span>
                  </div>
                </li>
              ))}
              {mail.list.length === 0 && (
                <li className="pt-16 text-center text-subhead text-ink-2">
                  {mail.query ? `No messages matched “${mail.query}”` : "Nothing here"}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Compose window */}
      <AnimatePresence>
        {draft && (
          <motion.section
            role="dialog"
            aria-label="New message"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="absolute bottom-0 right-16 z-20 flex h-[480px] w-[520px] flex-col overflow-hidden rounded-t-xl bg-surface-2 shadow-[0_8px_30px_rgba(0,0,0,.6)]"
          >
            <header className="flex h-10 shrink-0 items-center justify-between bg-surface-3 pl-4 pr-1 text-subhead font-medium">
              New Message
              <IconButton name="close" label="Discard" onClick={() => mail.setDraft(null)} className="size-8" />
            </header>
            <ComposeFields mail={mail} autoFocus />
            <footer className="flex h-14 shrink-0 items-center gap-3 px-4">
              <button
                type="button"
                onClick={mail.send}
                className="h-9 rounded-full bg-tint px-6 text-subhead font-medium text-on-tint transition-shadow hover:shadow-[0_1px_6px_rgba(0,0,0,.5)]"
              >
                Send
              </button>
              <span className="text-cap1 text-ink-2">Opens in your mail app</span>
              <IconButton name="trash" label="Discard draft" onClick={() => mail.setDraft(null)} className="ml-auto" />
            </footer>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
