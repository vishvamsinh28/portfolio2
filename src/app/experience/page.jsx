import { ExperienceApp } from "@/components/apps/experience-app";
import { WorkList } from "@/components/apps/work-list";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";
import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Experience",
  description: "Internships, mentorships, education and stack.",
};

export default function ExperiencePage() {
  return (
    <AppShell
      title="Experience"
      subtitle="Internships, mentorships and the open-source work in between."
      className="mx-auto max-w-3xl"
    >
      {/* The Mac opens the Calendar app fullscreen instead. */}
      <ExperienceApp />

      <div className="lg:hidden">
        <WorkList />
      </div>

      {/* Education — uncomment to bring it back.
      <section className="rise mt-9 [animation-delay:400ms]">
          <h2 className="font-mono text-cap2 uppercase tracking-[0.14em] text-ink-2 lg:text-white/80 lg:[text-shadow:0_1px_6px_rgba(0,25,70,.4)]">
            Education
          </h2>
          <ul className="mt-3 space-y-3">
            {DATA.education.map((school) => (
              <li
                key={school.school}
                className="card flex items-center gap-4 p-4"
              >
                <Image
                  src={school.logoUrl}
                  alt=""
                  width={48}
                  height={48}
                  className="size-11 shrink-0 rounded-xl border border-line bg-white object-contain p-1.5"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-headline">{school.school}</span>
                    <span className="font-mono text-cap1 tabular-nums text-ink-2">
                      {school.start} – {school.end}
                    </span>
                  </div>
                  <p className="mt-0.5 text-subhead text-ink-2">
                    {school.degree}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      */}

      <section className="rise mt-9 lg:hidden [animation-delay:460ms]">
        <h2 className="font-mono text-cap2 uppercase tracking-[0.14em] text-ink-2 lg:text-white/80 lg:[text-shadow:0_1px_6px_rgba(0,25,70,.4)]">
          Stack
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {DATA.skills.map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-line bg-white/[0.06] px-3 py-1.5 text-foot font-medium text-ink/80"
            >
              {skill}
            </span>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
