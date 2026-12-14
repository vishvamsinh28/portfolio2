/**
 * Desktop-only wallpaper: an original bloom of soft petals drawn in SVG
 * over the .desktop-bg gradient. Phones paint their own in pixel-home.
 * The hue shifts with --wall-hue ("Next desktop background").
 */
const PETALS = [-84, -60, -36, -12, 12, 36, 60, 84];

export function Wallpaper() {
  return (
    <div aria-hidden className="fixed inset-0 -z-10 select-none">
      <div className="desktop-bg hidden size-full lg:block">
        <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="size-full">
          <defs>
            <linearGradient id="wall-petal" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#0b2fa8" />
              <stop offset=".55" stopColor="#2f7cf2" />
              <stop offset="1" stopColor="#b5dcff" />
            </linearGradient>
            <linearGradient id="wall-core" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#1a4fd6" />
              <stop offset="1" stopColor="#e2f2ff" />
            </linearGradient>
            <filter id="wall-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
          </defs>
          <g transform="translate(900 1020)" filter="url(#wall-soft)">
            {PETALS.map((angle) => (
              <ellipse
                key={angle}
                cy="-400"
                rx="170"
                ry="430"
                transform={`rotate(${angle})`}
                fill="url(#wall-petal)"
                opacity=".62"
              />
            ))}
            {PETALS.filter((_, index) => index % 2 === 1).map((angle) => (
              <ellipse
                key={angle}
                cy="-250"
                rx="110"
                ry="280"
                transform={`rotate(${angle / 1.6})`}
                fill="url(#wall-core)"
                opacity=".5"
              />
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}
