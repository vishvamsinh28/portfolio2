import { DATA } from "@/data/resume";

/**
 * The inbox: a handful of notes from the site's owner to the visitor,
 * built from the résumé data so it never drifts. `body` is a list of
 * blocks — { p } paragraphs and { links } button rows.
 */
export function buildInbox(posts) {
  const latest = posts[0];
  const current = DATA.work[0];
  const social = DATA.contact.social;

  return [
    {
      id: "welcome",
      subject: "Thanks for stopping by 👋",
      date: DATA.lastUpdated,
      unread: true,
      starred: true,
      body: [
        { p: `Hey, I'm ${DATA.nickname} — ${DATA.role.toLowerCase()}.` },
        { p: DATA.summary },
        { p: "Have a look around: Projects, Blogs and Experience are all a tap away. If something here is useful to you, or you just want to say hi, hit Reply — it comes straight to me." },
      ],
    },
    {
      id: "now",
      subject: `What I'm up to: ${current.title} @ ${current.company}`,
      date: current.start,
      unread: true,
      body: [
        { p: `Since ${current.start} I've been working as ${current.title} at ${current.company}.` },
        ...current.description.slice(0, 2).map((p) => ({ p })),
        { links: [{ label: "Full experience", href: "/experience" }] },
      ],
    },
    latest && {
      id: "blog",
      subject: `On the blog: ${latest.title}`,
      date: latest.publishedAt,
      body: [
        { p: "I write up the things I wish someone had told me earlier — internships, open-source programs, getting started." },
        ...(latest.summary ? [{ p: latest.summary }] : []),
        {
          links: [
            { label: "Read the post", href: `/blogs/${latest.slug}` },
            { label: "All posts", href: "/blogs" },
          ],
        },
      ],
    },
    {
      id: "projects",
      subject: "A few things I've built",
      date: DATA.lastUpdated,
      body: [
        { p: "Side projects, mostly — things I wanted to exist:" },
        ...DATA.projects.slice(0, 4).map((project) => ({
          p: `${project.title} — ${project.tagline}`,
        })),
        { links: [{ label: "Open Projects", href: "/projects" }, { label: "Play the arcade", href: "/arcade" }] },
      ],
    },
    {
      id: "links",
      subject: "Where else to find me",
      date: DATA.lastUpdated,
      body: [
        { p: "I'm most active on GitHub and X. LinkedIn works too." },
        {
          links: Object.entries(social).map(([label, { url }]) => ({
            label,
            href: url,
            external: true,
          })),
        },
      ],
    },
  ]
    .filter(Boolean)
    .map((message) => ({
      from: DATA.name,
      email: DATA.contact.email,
      snippet: message.body.find((block) => block.p)?.p ?? "",
      ...message,
    }));
}

/** "Jan 8" this year, "Jul 2025" otherwise; passes month labels through. */
export function mailDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  // "December 2026" parses, but has no day worth showing.
  if (/^[A-Za-z]+ \d{4}$/.test(String(value))) {
    return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== new Date().getFullYear() && { year: "numeric" }),
  });
}
