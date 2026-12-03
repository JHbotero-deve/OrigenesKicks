const TIME_ZONE = "America/Bogota";
const formatter = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
function getParts(date: Date) {
  const parts = formatter.formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day"), hour: value("hour"), minute: value("minute"), second: value("second") };
}
function getOffset(date: Date) {
  const p = getParts(date);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(date.getTime() / 1000) * 1000;
}
function atBogotaMidnight(year: number, month: number, day: number, reference: Date) {
  return new Date(Date.UTC(year, month - 1, day) - getOffset(reference));
}
export function startOfBogotaDay(date = new Date()) {
  const p = getParts(date);
  return atBogotaMidnight(p.year, p.month, p.day, date);
}
export function startOfNextBogotaDay(date = new Date()) {
  const p = getParts(date);
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  return atBogotaMidnight(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), date);
}
export function startOfBogotaMonthOffset(date = new Date(), monthOffset = 0) {
  const p = getParts(date);
  const target = new Date(Date.UTC(p.year, p.month - 1 + monthOffset, 1));
  return atBogotaMidnight(target.getUTCFullYear(), target.getUTCMonth() + 1, 1, date);
}
export function startOfBogotaMonth(date = new Date()) {
  return startOfBogotaMonthOffset(date, 0);
}
export function startOfNextBogotaMonth(date = new Date()) {
  return startOfBogotaMonthOffset(date, 1);
}
