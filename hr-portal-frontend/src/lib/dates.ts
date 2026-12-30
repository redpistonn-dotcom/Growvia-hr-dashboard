const pad = (n: number) => String(n).padStart(2, "0");

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export function fromISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

/** Monday of the week the date falls in. */
export const weekStartOf = (iso: string) => addDays(iso, -((fromISO(iso).getDay() + 6) % 7));

export const datesOfWeek = (weekStart: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

export const monthOf = (iso: string) => iso.slice(0, 7);

export function addMonths(month: string, count: number) {
  const d = fromISO(`${month}-01`);
  d.setMonth(d.getMonth() + count);
  return monthOf(toISO(d));
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

export const datesOfMonth = (month: string) => Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${pad(i + 1)}`);

export function datesBetween(from: string, to: string) {
  const dates: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) dates.push(d);
  return dates;
}

export function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export const formatDate = (iso: string) =>
  fromISO(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const formatDay = (iso: string) =>
  fromISO(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export const formatWeekday = (iso: string) => fromISO(iso).toLocaleDateString("en-IN", { weekday: "short" });

export const formatWeek = (weekStart: string) => {
  const short = (iso: string) => fromISO(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return `${short(weekStart)} to ${short(addDays(weekStart, 6))}`;
};

export const formatMonth = (month: string) =>
  fromISO(`${month}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export function formatTime(time?: string) {
  if (!time) return "—";
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "am" : "pm"}`;
}

export const formatDuration = (minutes: number) => `${Math.floor(minutes / 60)}h ${pad(minutes % 60)}m`;
