import Image from "next/image";

// Minutes per hour, midnight → 11 PM: [development, browsing/social].
const HOURS = [
  [24, 12],
  [8, 4],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 2],
  [4, 6],
  [10, 8],
  [30, 6],
  [48, 10],
  [56, 14],
  [44, 10],
  [52, 16],
  [58, 8],
  [50, 12],
  [60, 10],
  [46, 14],
  [20, 18],
  [8, 22],
  [36, 12],
  [54, 16],
  [58, 20],
  [30, 14],
  [6, 4],
];

const TOP_APPS = [
  { name: "Claude", time: "4h 13m", src: "/icons/claude.png" },
  { name: "VS Code", time: "3h 02m", src: "/icons/vscode.png" },
  { name: "Chrome", time: "2h 21m", src: "/icons/chrome.png" },
  { name: "Terminal", time: "1h 12m", src: "/icons/terminal.png" },
];

/** The Screen Time content — the front face of the phone widget. */
export function ScreenTimeCard() {
  return (
    <div className="flex h-full flex-col">
      <div className="p-4 pb-2.5">
        <div className="flex items-baseline gap-2">
          <p className="text-[27px] font-bold tracking-[-0.02em]">11h 38m</p>
          <p className="text-cap1 text-ink-2">Today</p>
        </div>

        <div className="relative mt-2.5 h-[72px]">
          <div className="absolute inset-x-0 top-0 border-t border-white/10" />
          <div className="absolute inset-x-0 top-1/2 border-t border-white/10" />
          <span className="absolute -top-1.5 right-0 text-[9px] text-ink-2">
            2h
          </span>
          <span className="absolute right-0 top-[calc(50%-0.7rem)] text-[9px] text-ink-2">
            1h
          </span>
          <div className="flex h-full items-end gap-[3px] pr-5">
            {HOURS.map(([dev, browse], hour) => (
              <div
                key={hour}
                className="flex h-full flex-1 flex-col justify-end"
              >
                <div
                  className="w-full rounded-t-[2px] bg-[#ff9f0a]"
                  style={{ height: `${(browse / 120) * 100}%` }}
                />
                <div
                  className="w-full rounded-b-[1px] bg-[#0a84ff]"
                  style={{ height: `${(dev / 120) * 100}%` }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1 flex justify-between pr-5 text-[9px] text-ink-2">
          <span>12 AM</span>
          <span>6 AM</span>
          <span>12 PM</span>
          <span>6 PM</span>
        </div>

        <div className="mt-2.5 flex gap-5">
          <Legend color="bg-[#0a84ff]" label="Development" value="8h 24m" />
          <Legend
            color="bg-[#ff9f0a]"
            label="Browsing & Social"
            value="3h 14m"
          />
        </div>
      </div>

      <div className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-white/[0.08] bg-white/[0.03] p-4 pt-3">
        {TOP_APPS.map(({ name, time, src }) => (
          <div key={name} className="flex items-center gap-2.5">
            <Image
              src={src}
              alt=""
              width={96}
              height={96}
              className="size-9 shrink-0 select-none"
            />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-foot font-medium">
                {name}
              </span>
              <span className="block text-cap1 text-ink-2">{time}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Legend({ color, label, value }) {
  return (
    <p className="leading-tight">
      <span className="flex items-center gap-1.5 text-cap1 font-medium">
        <span className={`size-2 rounded-full ${color}`} />
        {label}
      </span>
      <span className="mt-0.5 block text-foot font-semibold">{value}</span>
    </p>
  );
}
