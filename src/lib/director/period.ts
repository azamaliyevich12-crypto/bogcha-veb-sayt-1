/**
 * Boshliq paneli davr filtri (PRD 3.1): Bugun | Shu hafta | Shu oy | O'tgan oy | 3 oy | Yillik | Maxsus oraliq.
 * Barcha chegaralar Toshkent vaqti bo'yicha (UTC+5, yozgi vaqt yo'q) hisoblanadi.
 */

export const PERIODS = ["today", "week", "month", "lastMonth", "3months", "year", "custom"] as const;
export type PeriodKey = (typeof PERIODS)[number];

export type Range = { from: Date; to: Date };
export type Period = Range & {
  key: PeriodKey;
  /** Taqqoslash uchun oldingi davr (masalan, "shu oy"ning shu kunigacha ↔ o'tgan oyning shu kunigacha) */
  prev: Range;
  /** Maxsus oraliq uchun forma qiymatlari (YYYY-MM-DD) */
  fromInput: string;
  toInput: string;
};

const TZ_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CUSTOM_DAYS = 3 * 366;

/** Toshkentdagi sana qismlari */
export function tkParts(d: Date) {
  const s = new Date(d.getTime() + TZ_OFFSET_MS);
  return { y: s.getUTCFullYear(), m: s.getUTCMonth(), d: s.getUTCDate(), dow: (s.getUTCDay() + 6) % 7 };
}

/** Toshkent vaqti bo'yicha y-m-d 00:00 → UTC Date (oy va kun chegaradan oshsa, Date o'zi to'g'rilaydi) */
export function tkDate(y: number, m: number, d = 1): Date {
  return new Date(Date.UTC(y, m, d) - TZ_OFFSET_MS);
}

export function startOfTkDay(d: Date): Date {
  const p = tkParts(d);
  return tkDate(p.y, p.m, p.d);
}

export function startOfTkMonth(d: Date): Date {
  const p = tkParts(d);
  return tkDate(p.y, p.m, 1);
}

/** Toshkent vaqti bo'yicha YYYY-MM-DD */
export function tkDayKey(d: Date): string {
  const p = tkParts(d);
  return `${p.y}-${String(p.m + 1).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** Toshkent vaqti bo'yicha YYYY-MM */
export function tkMonthKey(d: Date): string {
  return tkDayKey(d).slice(0, 7);
}

/** Sanani n oy oldinga/orqaga suradi; oy oxiri qisqa bo'lsa, oxirgi kunga tushiriladi (31-mart → 28/29-fevral) */
export function shiftMonths(date: Date, n: number): Date {
  const local = new Date(date.getTime() + TZ_OFFSET_MS);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth() + n;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const shifted = Date.UTC(
    y,
    m,
    Math.min(local.getUTCDate(), lastDay),
    local.getUTCHours(),
    local.getUTCMinutes(),
    local.getUTCSeconds(),
    local.getUTCMilliseconds(),
  );
  return new Date(shifted - TZ_OFFSET_MS);
}

const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "YYYY-MM-DD" → Toshkentdagi o'sha kunning boshi; noto'g'ri sana bo'lsa null */
export function parseDateInput(value: string | undefined | null): Date | null {
  const match = value ? DATE_INPUT.exec(value) : null;
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const date = tkDate(y, m, d);
  const p = tkParts(date);
  return p.y === y && p.m === m && p.d === d ? date : null;
}

function isPeriodKey(value: unknown): value is PeriodKey {
  return typeof value === "string" && (PERIODS as readonly string[]).includes(value);
}

/**
 * URL parametrlaridan davrni aniqlaydi. Noma'lum yoki noto'g'ri qiymatlarda — "shu oy".
 * `to` har doim istisno chegara: [from, to).
 */
export function resolvePeriod(
  params: { period?: string | string[]; from?: string | string[]; to?: string | string[] },
  now: Date,
  fallback: PeriodKey = "month",
): Period {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const raw = one(params.period);
  let key: PeriodKey = isPeriodKey(raw) ? raw : fallback;
  const today = startOfTkDay(now);
  let from: Date;
  let to: Date = now;
  let prev: Range;

  switch (key) {
    case "today":
      from = today;
      prev = { from: new Date(from.getTime() - DAY_MS), to: new Date(now.getTime() - DAY_MS) };
      break;
    case "week":
      from = new Date(today.getTime() - tkParts(now).dow * DAY_MS);
      prev = { from: new Date(from.getTime() - 7 * DAY_MS), to: new Date(now.getTime() - 7 * DAY_MS) };
      break;
    case "lastMonth":
      to = startOfTkMonth(now);
      from = shiftMonths(to, -1);
      prev = { from: shiftMonths(from, -1), to: from };
      break;
    case "3months":
      from = shiftMonths(startOfTkMonth(now), -2);
      prev = { from: shiftMonths(from, -3), to: shiftMonths(now, -3) };
      break;
    case "year": {
      const p = tkParts(now);
      from = tkDate(p.y, 0, 1);
      prev = { from: tkDate(p.y - 1, 0, 1), to: shiftMonths(now, -12) };
      break;
    }
    case "custom": {
      const start = parseDateInput(one(params.from));
      const end = parseDateInput(one(params.to));
      if (start && end && start <= end && (end.getTime() - start.getTime()) / DAY_MS <= MAX_CUSTOM_DAYS) {
        from = start;
        to = new Date(end.getTime() + DAY_MS); // oxirgi kun ham kiradi
        const span = to.getTime() - from.getTime();
        prev = { from: new Date(from.getTime() - span), to: from };
        break;
      }
      key = "month";
      from = startOfTkMonth(now);
      prev = { from: shiftMonths(from, -1), to: shiftMonths(now, -1) };
      break;
    }
    case "month":
    default:
      from = startOfTkMonth(now);
      prev = { from: shiftMonths(from, -1), to: shiftMonths(now, -1) };
  }

  return {
    key,
    from,
    to,
    prev,
    fromInput: tkDayKey(from),
    toInput: tkDayKey(new Date(Math.max(from.getTime(), to.getTime() - 1))),
  };
}

/** Oxirgi n oyning boshlari (eskisidan yangisiga), joriy oy ham kiradi */
export function lastMonths(now: Date, n: number): Date[] {
  const current = startOfTkMonth(now);
  return Array.from({ length: n }, (_, i) => shiftMonths(current, i - (n - 1)));
}

/** O'sish foizi: oldingi qiymat 0 bo'lsa null (cheksiz o'sishni ko'rsatmaymiz) */
export function growthPercent(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

/** URL uchun davr parametrlari (boshqa sahifaga o'tganda filtr saqlanadi) */
export function periodQuery(p: Pick<Period, "key" | "fromInput" | "toInput">): string {
  const q = new URLSearchParams({ period: p.key });
  if (p.key === "custom") {
    q.set("from", p.fromInput);
    q.set("to", p.toInput);
  }
  return q.toString();
}

/**
 * Grafik uchun kun yoki oy kalitlari: oraliq 92 kundan uzun bo'lsa — oylar.
 * `to` sifatida hozirgi vaqtdan keyingi sana berilsa, kelajak kunlari qo'shilmaydi.
 */
export function bucketsFor(range: Range, now: Date): { unit: "day" | "month"; keys: string[] } {
  const end = new Date(Math.min(range.to.getTime(), now.getTime() + 1) - 1);
  const days = Math.ceil((end.getTime() - range.from.getTime()) / DAY_MS);
  if (days > 92) {
    const keys: string[] = [];
    for (let d = startOfTkMonth(range.from); d <= end; d = shiftMonths(d, 1)) keys.push(tkMonthKey(d));
    return { unit: "month", keys };
  }
  const keys: string[] = [];
  for (let d = startOfTkDay(range.from); d <= end; d = new Date(d.getTime() + DAY_MS)) keys.push(tkDayKey(d));
  return { unit: "day", keys };
}

const MONTH_INPUT = /^(\d{4})-(\d{2})$/;

/**
 * Oylik hisobot davri: "YYYY-MM" (so'nggi 24 oy ichida, aks holda joriy oy).
 * Joriy oy bo'lsa — bugungacha; taqqoslash o'tgan oyning shu davri bilan.
 */
export function monthPeriod(value: string | undefined, now: Date): Period & { month: string } {
  const current = startOfTkMonth(now);
  const match = value ? MONTH_INPUT.exec(value) : null;
  let from = current;
  if (match) {
    const candidate = tkDate(Number(match[1]), Number(match[2]) - 1, 1);
    if (candidate <= current && candidate >= shiftMonths(current, -23)) from = candidate;
  }
  const monthEnd = shiftMonths(from, 1);
  const to = monthEnd > now ? now : monthEnd;
  const prev = { from: shiftMonths(from, -1), to: monthEnd > now ? shiftMonths(now, -1) : from };
  return {
    key: "custom",
    from,
    to,
    prev,
    month: tkMonthKey(from),
    fromInput: tkDayKey(from),
    toInput: tkDayKey(new Date(to.getTime() - 1)),
  };
}
