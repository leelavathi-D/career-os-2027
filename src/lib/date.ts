// All "calendar day" logic uses Asia/Kolkata. Dates are handled as YYYY-MM-DD strings.
export const TZ = "Asia/Kolkata";

const ymdFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

export function todayIST(now: Date = new Date()): string {
  return ymdFmt.format(now);
}

export function parseYMD(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function addDays(s: string, n: number): string {
  const d = parseYMD(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toYMD(d);
}
export function diffDays(a: string, b: string): number {
  return Math.round((parseYMD(a).getTime() - parseYMD(b).getTime()) / 86400000);
}
/** Monday of the week containing the date. */
export function weekStart(s: string): string {
  const d = parseYMD(s);
  const dow = (d.getUTCDay() + 6) % 7; // Mon=0
  return addDays(s, -dow);
}
export function dayOfWeek(s: string): number {
  return parseYMD(s).getUTCDay(); // Sun=0
}
export function isWeekend(s: string): boolean {
  const d = dayOfWeek(s);
  return d === 0 || d === 6;
}
export function monthKey(s: string): string {
  return s.slice(0, 7);
}
export function formatDate(s: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!s) return "—";
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(parseYMD(s.slice(0, 10)));
}
export function formatTime(t: string | null | undefined) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const ap = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${ap}`;
}
export function nowIST() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const h = parts.find((p) => p.type === "hour")!.value;
  const m = parts.find((p) => p.type === "minute")!.value;
  return `${h === "24" ? "00" : h}:${m}`;
}
export const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
