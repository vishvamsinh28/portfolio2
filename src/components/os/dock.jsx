"use client";

import { APPS, IOS_DOCK } from "@/components/os/apps";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const isOn = (pathname, href) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);

const SLAB =
  "bg-[#1a1a1e]/60 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,.14),inset_0_0_0_.5px_rgba(255,255,255,.08),0_18px_44px_-12px_rgba(0,0,0,.7)]";

export function Dock() {
  const pathname = usePathname();

  return (
    <>
      {/* macOS: name tooltip on hover, a gentle lift, running dot. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 hidden justify-center pb-3 lg:flex">
        <nav
          aria-label="Dock"
          className={cn(
            "pointer-events-auto flex items-end gap-2 rounded-[24px] px-2.5 py-2",
            SLAB,
          )}
        >
          {APPS.map((app) => {
            const active = isOn(pathname, app.href);
            return (
              <Link
                key={app.href}
                href={app.href}
                aria-label={app.title}
                aria-current={active ? "page" : undefined}
                className="group relative flex flex-col items-center"
              >
                <span className="pointer-events-none absolute -top-[52px] whitespace-nowrap opacity-0 transition-opacity delay-100 duration-150 group-hover:opacity-100">
                  <span className="relative block rounded-xl bg-[#2b2b2f]/95 px-3.5 py-1.5 text-foot text-ink shadow-[0_0_0_.5px_rgba(255,255,255,.1),0_6px_20px_rgba(0,0,0,.5)] backdrop-blur-xl">
                    {app.title}
                    <span
                      aria-hidden
                      className="absolute -bottom-[5px] left-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-[#2b2b2f]/95"
                    />
                  </span>
                </span>
                <span className="block size-14 transition-transform duration-200 ease-out will-change-transform group-hover:-translate-y-1.5 group-hover:scale-[1.08] group-active:translate-y-0 group-active:scale-95">
                  <Image
                    src={app.src}
                    alt=""
                    width={128}
                    height={128}
                    draggable={false}
                    className="size-full select-none"
                  />
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 size-[3.5px] rounded-full bg-ink/60 transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
              </Link>
            );
          })}
        </nav>
      </div>

      {/* iOS: home screen only — an open app never shows the dock. */}
      {pathname === "/" && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
          <nav
            aria-label="Dock"
            className={cn(
              "pointer-events-auto mx-auto flex max-w-sm items-center justify-around rounded-[30px] px-2 py-2.5",
              SLAB,
            )}
          >
            {IOS_DOCK.map((app) => (
              <Link
                key={app.href}
                href={app.href}
                aria-label={app.label}
                {...(app.external && {
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
                className="block size-[60px] transition-transform duration-100 active:scale-90"
              >
                <Image
                  src={app.src}
                  alt=""
                  width={128}
                  height={128}
                  draggable={false}
                  className="size-full select-none"
                />
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
