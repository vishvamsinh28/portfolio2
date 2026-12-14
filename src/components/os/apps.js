import { DATA } from "@/data/resume";

/**
 * Every app the shell knows about. `icon` keys into system-icons.jsx, so
 * the Windows taskbar and the Pixel home screen draw the same set in their
 * own dialect.
 */
const ALL = {
  files: { href: "/", label: "Home", title: "File Explorer", icon: "files" },
  projects: { href: "/projects", label: "Projects", title: "Projects", icon: "projects" },
  arcade: { href: "/arcade", label: "Arcade", title: "Arcade", icon: "arcade" },
  blogs: { href: "/blogs", label: "Blogs", title: "Blogs", icon: "blogs" },
  experience: { href: "/experience", label: "Experience", title: "Experience", icon: "experience" },
  mail: {
    href: `mailto:${DATA.contact.email}`,
    label: "Mail",
    title: "Mail",
    icon: "mail",
    external: true,
  },
  github: { href: DATA.contact.social.GitHub.url, label: "GitHub", title: "GitHub", icon: "github", external: true },
  linkedin: { href: DATA.contact.social.LinkedIn.url, label: "LinkedIn", title: "LinkedIn", icon: "linkedin", external: true },
  x: { href: DATA.contact.social.X.url, label: "X", title: "X", icon: "x", external: true },
  instagram: { href: DATA.contact.social.Instagram.url, label: "Instagram", title: "Instagram", icon: "instagram", external: true },
};

const pick = (...keys) => keys.map((key) => ({ key, ...ALL[key] }));

/** Windows taskbar: pinned apps, Home (File Explorer) first. */
export const TASKBAR_APPS = pick("files", "projects", "arcade", "blogs", "experience");

/** Windows Start menu "Pinned" grid. */
export const START_PINNED = pick(
  "projects",
  "arcade",
  "blogs",
  "experience",
  "mail",
  "github",
  "linkedin",
  "x",
  "instagram",
);

/** Pixel home screen: the favourites row above the search bar. */
export const PIXEL_DOCK = pick("projects", "blogs", "experience", "mail");

/** Pixel home screen: the icon row under the widgets (same 4-column grid). */
export const PIXEL_HOME = pick("github", "linkedin", "x", "instagram");

/** Pixel app drawer: everything, alphabetical like the real one. */
export const DRAWER_APPS = pick(
  "projects",
  "arcade",
  "blogs",
  "experience",
  "mail",
  "github",
  "linkedin",
  "x",
  "instagram",
).sort((a, b) => a.label.localeCompare(b.label));

/** Whether `pathname` is inside the app at `href`. */
export const isOn = (pathname, href) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);
