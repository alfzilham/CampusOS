// Dates are always shown in id-ID, 24-hour, Asia/Jakarta (WIB), per PROMPT §7.
// The prototype runs on a fixed demo clock so every state is reproducible (PROTOTYPE §3).
export const TZ = "Asia/Jakarta";
export const DEMO_NOW = new Date("2026-11-30T09:20:00+07:00"); // Senin, 30 November 2026, 09.20 WIB

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...o });
const fDay = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fShort = fmt({ weekday: "short", day: "numeric", month: "short" });
const fDate = fmt({ day: "numeric", month: "long", year: "numeric" });
const fTime = fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fWeekday = fmt({ weekday: "short" });
const fDayNum = fmt({ day: "numeric" });
const fMonthYear = fmt({ month: "long", year: "numeric" });
const fYmd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

export const longDate = (d: Date) => fDay.format(d);
export const shortDate = (d: Date) => fShort.format(d);
export const plainDate = (d: Date) => fDate.format(d);
/** "09.20" (id-ID uses a dot as the time separator). */
export const time = (d: Date) => fTime.format(d);
export const weekday = (d: Date) => fWeekday.format(d);
export const dayNum = (d: Date) => fDayNum.format(d);
export const monthYear = (d: Date) => fMonthYear.format(d);
/** Campus calendar date key, "2026-11-30". */
export const ymd = (d: Date) => fYmd.format(d);

export const at = (date: string, hm: string) => new Date(`${date}T${hm}:00+07:00`);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
export const sameDay = (a: Date, b: Date) => ymd(a) === ymd(b);

/** Monday of the campus week containing d. */
export function weekStart(d: Date) {
  const wd = new Date(ymd(d) + "T12:00:00+07:00").getUTCDay(); // 0 = Minggu
  return at(ymd(addDays(d, -((wd + 6) % 7))), "00:00");
}

/** "2 hari lagi", "3 jam lagi", "Terlambat 1 hari". */
export function relative(due: Date, now = DEMO_NOW) {
  const ms = due.getTime() - now.getTime();
  const abs = Math.abs(ms);
  const h = Math.round(abs / 3_600_000);
  const unit = h < 1 ? `${Math.max(1, Math.round(abs / 60_000))} menit` : h < 24 ? `${h} jam` : `${Math.round(h / 24)} hari`;
  return ms >= 0 ? `${unit} lagi` : `Terlambat ${unit}`;
}

export function greeting(d = DEMO_NOW) {
  const h = Number(time(d).slice(0, 2));
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
}
