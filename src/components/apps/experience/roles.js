import { DATA } from "@/data/resume";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** "Oct 2026" → months since year 0, so spans compare as plain numbers. */
function monthIndex(label) {
  const [month, year] = label.split(" ");
  return Number(year) * 12 + MONTHS.indexOf(month.slice(0, 3).toLowerCase());
}

/* Calendar event colours, one per role. */
const COLORS = ["#7fd1ae", "#7cb7ff", "#ffb68b", "#d0bcff", "#f6d776"];

/** "Now" is the résumé's own date, so the calendar never drifts from it. */
export const NOW = monthIndex(DATA.lastUpdated);

export const ROLES = DATA.work.map((work, index) => ({
  ...work,
  id: index,
  color: COLORS[index % COLORS.length],
  from: monthIndex(work.start),
  to: work.end ? monthIndex(work.end) : NOW,
  current: !work.end,
  when: `${work.start} – ${work.end ?? "Present"}`,
}));

export const YEARS = Array.from(
  { length: Math.floor(NOW / 12) - Math.floor(Math.min(...ROLES.map((r) => r.from)) / 12) + 1 },
  (_, i) => Math.floor(NOW / 12) - i,
);
