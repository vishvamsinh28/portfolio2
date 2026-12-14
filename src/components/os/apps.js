import {
  GithubIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
} from "@/components/os/app-icon";
import { DATA } from "@/data/resume";

/** macOS dock + nav: Finder is Home, like a real Mac. */
export const APPS = [
  { href: "/", label: "Home", title: "Finder", src: "/icons/finder.png" },
  {
    href: "/projects",
    label: "Projects",
    title: "Projects",
    src: "/icons/appstore.png",
  },
  { href: "/blogs", label: "Blogs", title: "Blogs", src: "/icons/notes.png" },
  {
    href: "/experience",
    label: "Exp",
    title: "Experience",
    src: "/icons/calendar.png",
  },
];

/**
 * iOS dock: the four most-used apps. No Home — you're already there, and
 * the dock only exists on the home screen.
 */
export const IOS_DOCK = [
  { href: "/projects", label: "Projects", src: "/icons/appstore.png" },
  { href: "/blogs", label: "Blogs", src: "/icons/notes.png" },
  { href: "/experience", label: "Exp", src: "/icons/calendar.png" },
  {
    href: `mailto:${DATA.contact.email}`,
    label: "Mail",
    src: "/icons/mail.png",
    external: true,
  },
];

/** The springboard grid: socials only, so nothing repeats the dock. */
export const SOCIAL_APPS = [
  {
    href: DATA.contact.social.Instagram.url,
    label: "Instagram",
    Icon: InstagramIcon,
    external: true,
  },
  {
    href: DATA.contact.social.GitHub.url,
    label: "GitHub",
    Icon: GithubIcon,
    external: true,
  },
  {
    href: DATA.contact.social.LinkedIn.url,
    label: "LinkedIn",
    Icon: LinkedInIcon,
    external: true,
  },
  {
    href: DATA.contact.social.X.url,
    label: "X",
    Icon: XIcon,
    external: true,
  },
];
