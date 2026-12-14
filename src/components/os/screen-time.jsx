import Image from "next/image";

/**
 * A Digital Wellbeing-style widget: today's screen time as a donut, one arc
 * per app, the legend beside it. The front face of the phone widget.
 */
const APPS = [
  { name: "Claude", minutes: 253, color: "#a8c7fa", src: "/icons/claude.png" },
  { name: "VS Code", minutes: 182, color: "#7fd1ae", src: "/icons/vscode.png" },
  { name: "Chrome", minutes: 141, color: "#ffb68b", src: "/icons/chrome.png" },
  { name: "Terminal", minutes: 72, color: "#d0bcff", src: "/icons/terminal.png" },
  { name: "Other", minutes: 50, color: "#5d6270" },
];

const TOTAL = APPS.reduce((sum, app) => sum + app.minutes, 0);

const duration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} hr ${m} min` : `${m} min`;
};

export function ScreenTimeCard() {
  return (
    <div className="flex h-full flex-col p-5">
      <p className="text-subhead font-medium text-ink-2">Screen time today</p>

      <div className="mt-3 flex min-h-0 flex-1 items-center gap-5">
        <Donut />
        <ul className="min-w-0 flex-1 space-y-2.5">
          {APPS.filter((app) => app.src).map((app) => (
            <li key={app.name} className="flex items-center gap-2.5">
              <span className="relative shrink-0">
                <Image
                  src={app.src}
                  alt=""
                  width={64}
                  height={64}
                  className="size-7 select-none rounded-full"
                />
                <span
                  aria-hidden
                  className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-surface"
                  style={{ background: app.color }}
                />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-subhead font-medium">{app.name}</span>
                <span className="block text-cap1 text-ink-2">{duration(app.minutes)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Donut() {
  const r = 46;
  const circumference = 2 * Math.PI * r;
  const gap = 5;
  let offset = 0;

  return (
    <div className="relative size-[132px] shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        {APPS.map((app) => {
          const length = (app.minutes / TOTAL) * circumference;
          const arc = (
            <circle
              key={app.name}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={app.color}
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={`${Math.max(0, length - gap - 13)} ${circumference}`}
              strokeDashoffset={-offset - (gap + 13) / 2}
            />
          );
          offset += length;
          return arc;
        })}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[26px] font-medium">{Math.floor(TOTAL / 60)}h</span>
        <span className="mt-1 text-cap1 text-ink-2">{TOTAL % 60} min</span>
      </span>
    </div>
  );
}
