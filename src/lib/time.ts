export const TZ = "Asia/Kolkata";
export const GRID_START_MIN = 7 * 60;
export const GRID_END_MIN = 24 * 60 + 30;
export const DAY_MS = 24 * 60 * 60 * 1000;

const istFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export type IstParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  date: string;
  weekday: number;
};

export function istParts(input: Date | string): IstParts {
  const date = typeof input === "string" ? new Date(input) : input;
  const parts = Object.fromEntries(istFormatter.formatToParts(date).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour);
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  const isoDate = `${parts.year}-${parts.month}-${parts.day}`;
  const weekday = new Date(`${isoDate}T12:00:00+05:30`).getUTCDay();
  return { year, month, day, hour, minute, second, date: isoDate, weekday };
}

export function istDate(input: Date | string = new Date()): string {
  return istParts(input).date;
}

export function istMinutes(input: Date | string): number {
  const p = istParts(input);
  return p.hour * 60 + p.minute;
}

export function atIst(date: string, minutes: number): string {
  const dayOffset = Math.floor(minutes / (24 * 60));
  const mins = ((minutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const base = new Date(`${date}T00:00:00+05:30`);
  base.setUTCDate(base.getUTCDate() + dayOffset);
  const hh = String(Math.floor(mins / 60)).padStart(2, "0");
  const mm = String(mins % 60).padStart(2, "0");
  const ymd = istDate(base);
  return new Date(`${ymd}T${hh}:${mm}:00+05:30`).toISOString();
}

export function addDays(date: string, days: number): string {
  const base = new Date(`${date}T12:00:00+05:30`);
  base.setUTCDate(base.getUTCDate() + days);
  return istDate(base);
}

export function mondayOf(date: string): string {
  const weekday = istParts(`${date}T12:00:00+05:30`).weekday;
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addDays(date, delta);
}

export function weekDates(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function formatTime(input: string): string {
  const p = istParts(input);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

export function formatDayLabel(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${date}T12:00:00+05:30`));
}

export function formatLongDay(date: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${date}T12:00:00+05:30`));
}

export function durationMinutes(start: string, end: string): number {
  return Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
}

export function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function columnDateFor(start: string): string {
  const p = istParts(start);
  if (p.hour < 7) return addDays(p.date, -1);
  return p.date;
}

export function minutesFromGridStart(start: string, columnDate: string): number {
  const startMs = new Date(start).getTime();
  const gridMs = new Date(`${columnDate}T07:00:00+05:30`).getTime();
  return Math.round((startMs - gridMs) / 60000);
}

export function daysUntil(target: string, from: string = istDate()): number {
  const a = new Date(`${from}T12:00:00+05:30`).getTime();
  const b = new Date(`${target}T12:00:00+05:30`).getTime();
  return Math.round((b - a) / DAY_MS);
}

export function weekdayName(weekday: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekday] ?? "";
}
