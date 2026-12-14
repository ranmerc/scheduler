// Pure date/recurrence logic for the apply layer (template calendar).
// Dates are local calendar dates as YYYY-MM-DD strings. Day arithmetic uses
// UTC noon internally so DST/local timezone never shifts a day.

export type Freq = "none" | "daily" | "weekly" | "monthly" | "yearly";
export type MonthMode = "day" | "weekday";

export type SeriesRule = {
  templateId: string;
  startDate: string;
  freq: Freq;
  interval: number;
  // Bitmask over JS weekday (0=Sunday .. 6=Saturday), bit 1<<weekday. Weekly only.
  weekdayMask: number | null;
  monthMode: MonthMode | null;
  // "ordinal:weekday" e.g. "2:1" = 2nd Monday, "-1:5" = last Friday. Monthly/yearly.
  monthWeekday: string | null;
  untilDate: string | null;
  occurrences: number | null;
};

export type SeriesLike = SeriesRule & { id: string; createdAt: number };

const DAY_MS = 86_400_000;

export function parseDate(s: string): { y: number; m: number; d: number } {
  const [y = 1970, mo = 1, d = 1] = s.split("-").map(Number);
  return { y, m: mo, d };
}

export function formatDate(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function toUtcMs(s: string): number {
  const { y, m, d } = parseDate(s);
  return Date.UTC(y, m - 1, d, 12);
}

export function todayString(now = new Date()): string {
  return formatDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(s: string, days: number): string {
  const dt = new Date(toUtcMs(s) + days * DAY_MS);
  return formatDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function diffDays(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

export function weekdayOf(s: string): number {
  return new Date(toUtcMs(s)).getUTCDay();
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
}

function sundayOfWeek(s: string): string {
  return addDays(s, -weekdayOf(s));
}

// "ordinal:weekday" match for a date inside its month.
function matchesMonthWeekday(s: string, monthWeekday: string): boolean {
  const [ordRaw = "1", wdRaw = "1"] = monthWeekday.split(":");
  const ordinal = Number(ordRaw);
  const wd = Number(wdRaw);
  if (weekdayOf(s) !== wd) return false;
  const { y, m, d } = parseDate(s);
  if (ordinal > 0) return Math.floor((d - 1) / 7) + 1 === ordinal;
  // -1 = last occurrence of that weekday in the month.
  return d + 7 > daysInMonth(y, m);
}

export function monthWeekdayOf(s: string): string {
  const { y, m, d } = parseDate(s);
  const wd = weekdayOf(s);
  if (d + 7 > daysInMonth(y, m)) return `-1:${wd}`;
  return `${Math.floor((d - 1) / 7) + 1}:${wd}`;
}

function monthlyMatches(series: SeriesRule, date: string): boolean {
  if (series.monthMode === "weekday" && series.monthWeekday) {
    return matchesMonthWeekday(date, series.monthWeekday);
  }
  return parseDate(date).d === parseDate(series.startDate).d;
}

// Does the series produce an occurrence on `date` (ignoring limit counting)?
function rawMatches(series: SeriesRule, date: string): boolean {
  if (date < series.startDate) return false;
  if (series.untilDate && date > series.untilDate) return false;
  const start = parseDate(series.startDate);
  const at = parseDate(date);
  switch (series.freq) {
    case "none":
      return date === series.startDate;
    case "daily":
      return diffDays(series.startDate, date) % series.interval === 0;
    case "weekly": {
      if (!series.weekdayMask) return false;
      const weeks = diffDays(sundayOfWeek(series.startDate), sundayOfWeek(date)) / 7;
      if (weeks % series.interval !== 0) return false;
      return (series.weekdayMask & (1 << weekdayOf(date))) !== 0;
    }
    case "monthly": {
      const months = (at.y - start.y) * 12 + (at.m - start.m);
      if (months % series.interval !== 0) return false;
      return monthlyMatches(series, date);
    }
    case "yearly": {
      if ((at.y - start.y) % series.interval !== 0) return false;
      if (at.m !== start.m) return false;
      return monthlyMatches(series, date);
    }
  }
}

// 1-based index of this occurrence within the series (for COUNT limits).
function occurrenceIndex(series: SeriesRule, date: string): number {
  const start = parseDate(series.startDate);
  const at = parseDate(date);
  switch (series.freq) {
    case "none":
      return 1;
    case "daily":
      return diffDays(series.startDate, date) / series.interval + 1;
    case "weekly": {
      const mask = series.weekdayMask ?? 0;
      const startSunday = sundayOfWeek(series.startDate);
      const weeks = diffDays(startSunday, sundayOfWeek(date)) / 7;
      const periods = weeks / series.interval;
      const bits = (n: number) => {
        let c = 0;
        for (let b = 0; b < 7; b += 1) if ((n & (1 << b)) !== 0) c += 1;
        return c;
      };
      let firstWeekCount = 0;
      for (let wd = 0; wd < 7; wd += 1) {
        if ((mask & (1 << wd)) !== 0 && addDays(startSunday, wd) >= series.startDate) {
          firstWeekCount += 1;
        }
      }
      let before = 0;
      for (let wd = 0; wd < weekdayOf(date); wd += 1) {
        if ((mask & (1 << wd)) !== 0) before += 1;
      }
      return firstWeekCount + (periods - 1) * bits(mask) + before + 1;
    }
    case "monthly": {
      const months = (at.y - start.y) * 12 + (at.m - start.m);
      return months / series.interval + 1;
    }
    case "yearly":
      return (at.y - start.y) / series.interval + 1;
  }
}

function occursOn(series: SeriesRule, date: string): boolean {
  if (!rawMatches(series, date)) return false;
  if (series.occurrences != null) {
    return occurrenceIndex(series, date) <= series.occurrences;
  }
  return true;
}

export type EffectiveDay = {
  templateId: string;
  seriesId: string;
  series: SeriesLike;
};

// Latest start_date wins; ties break by creation time, then id.
export function effectiveForDate(
  date: string,
  seriesList: readonly SeriesLike[],
): EffectiveDay | null {
  let best: EffectiveDay | null = null;
  for (const series of seriesList) {
    if (!occursOn(series, date)) continue;
    if (
      !best ||
      series.startDate > best.series.startDate ||
      (series.startDate === best.series.startDate &&
        (series.createdAt > best.series.createdAt ||
          (series.createdAt === best.series.createdAt && series.id > best.series.id)))
    ) {
      best = { templateId: series.templateId, seriesId: series.id, series };
    }
  }
  return best;
}

export function isPast(date: string, today: string): boolean {
  return date < today;
}

export function monthGrid(year: number, month: number): string[] {
  const first = formatDate(year, month, 1);
  const lead = weekdayOf(first);
  const start = addDays(first, -lead);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function repeatSummary(series: SeriesLike): string {
  const every = series.interval > 1 ? `${series.interval} ` : "";
  switch (series.freq) {
    case "none":
      return "does not repeat";
    case "daily":
      return `repeats ${every}daily`;
    case "weekly":
      return `repeats ${every}weekly`;
    case "monthly":
      return `repeats ${every}monthly`;
    case "yearly":
      return `repeats ${every}yearly`;
  }
}
