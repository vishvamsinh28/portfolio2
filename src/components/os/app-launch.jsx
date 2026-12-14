"use client";

import { handOffWindow, TitleBar } from "@/components/os/window";
import { ThemedIcon } from "@/components/os/system-icons";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Apps open the moment they're clicked. A click on any link into an app
 * draws that app's frame straight away (a Windows window, or Android's
 * icon-on-surface splash screen) while the page itself loads behind it;
 * the real app then takes over the same spot without animating twice.
 */
const APPS = [
  { prefix: "/projects", title: "Projects", icon: "projects" },
  { prefix: "/work/", title: "Projects", icon: "projects" },
  { prefix: "/arcade", title: "Projects", icon: "arcade" },
  { prefix: "/blogs", title: "Blogs", icon: "blogs" },
  { prefix: "/experience", title: "Experience", icon: "experience" },
  { prefix: "/mail", title: "Mail", icon: "mail", material: true },
];

const appFor = (pathname) => APPS.find((app) => pathname.startsWith(app.prefix));

/* Moving around inside one app (store → product page) needs no splash. */
const sameApp = (from, to) => appFor(from)?.title === appFor(to)?.title;

export function AppLaunch() {
  const pathname = usePathname();
  const [pending, setPending] = useState(null); // { href, app }

  // Catch app links as they're clicked, before the router starts loading.
  useEffect(() => {
    const onClick = (event) => {
      // Capture phase: Next's <Link> cancels the click's default once it
      // reaches React, so look before that happens.
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href]");
      if (!link || link.target === "_blank") return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      const app = appFor(url.pathname);
      if (!app || sameApp(location.pathname, url.pathname)) return;
      setPending({ href: url.pathname, app });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // The page arrived (or the visitor went elsewhere): the frame steps aside.
  useEffect(() => {
    setPending(null);
  }, [pathname]);

  // In development each page compiles on its first visit, which takes
  // seconds; compile them all quietly once the desktop has settled.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500));
    const id = idle(async () => {
      for (const route of ["/projects", "/blogs", "/experience", "/mail", "/arcade"]) {
        await fetch(route, { priority: "low" }).catch(() => {});
      }
    });
    return () => window.cancelIdleCallback?.(id);
  }, []);

  if (!pending) return null;
  return <LaunchFrame key={pending.href} app={pending.app} onCancel={() => setPending(null)} />;
}

function LaunchFrame({ app, onCancel }) {
  // Lets the real window know it is taking over a frame already on screen.
  useEffect(() => handOffWindow(), []);

  return (
    <>
      {/* Windows: the app's window, maximised, its content still to come. */}
      <div
        aria-hidden
        className={cn(
          "window-open fixed inset-x-0 bottom-12 top-0 z-[59] hidden flex-col bg-paper text-ink lg:flex",
          app.material && "theme-material",
        )}
      >
        <TitleBar title={app.title} icon={app.icon} onClose={onCancel} />
        <div className="flex-1" />
      </div>

      {/* Android: the splash screen — the app's icon on its surface colour. */}
      <div aria-hidden className="splash-in fixed inset-0 z-[44] flex items-center justify-center bg-paper lg:hidden">
        <span className="size-24">
          <ThemedIcon name={app.icon} />
        </span>
      </div>
    </>
  );
}
