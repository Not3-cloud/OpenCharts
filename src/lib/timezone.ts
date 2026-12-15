import { type Time, TickMarkType, isBusinessDay, isUTCTimestamp } from "lightweight-charts";

/**
 * The time zone every user-facing date and time is shown in: the chart's time
 * axis, crosshair and tooltips, the order, position and trade tables, the
 * journal, news and replay. Philippine Time (UTC+8, no daylight saving).
 *
 * Market rules keep their own zones and are not affected: forex session
 * colours, session breaks (00:00 UTC / 09:30 New York) and market-closed
 * checks describe when markets trade, not how times are displayed.
 */
export const DISPLAY_TIME_ZONE = "Asia/Manila";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface ZonedParts {
  year: number;
  /** 1–12 */
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = Sunday */
  weekday: number;
}

let partsFormatter: Intl.DateTimeFormat | undefined;

/** Calendar fields of `epochMs` as seen in {@link DISPLAY_TIME_ZONE}. */
export function zonedParts(epochMs: number): ZonedParts {
  partsFormatter ??= new Intl.DateTimeFormat("en-US", {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const f: Record<string, number> = {};
  for (const p of partsFormatter.formatToParts(new Date(epochMs))) {
    if (p.type !== "literal") f[p.type] = Number(p.value);
  }
  const year = f.year ?? 1970;
  const month = f.month ?? 1;
  const day = f.day ?? 1;
  return {
    year,
    month,
    day,
    hour: f.hour ?? 0,
    minute: f.minute ?? 0,
    second: f.second ?? 0,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "HH:mm" (or "HH:mm:ss") in the display zone. */
export function formatZonedTime(epochMs: number, withSeconds = false): string {
  const p = zonedParts(epochMs);
  return `${pad(p.hour)}:${pad(p.minute)}${withSeconds ? `:${pad(p.second)}` : ""}`;
}

/** "YYYY-MM-DD" of `date` in the display zone, e.g. for `<input type="date">`. */
export function zonedDateString(date: Date = new Date()): string {
  const p = zonedParts(date.getTime());
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Epoch ms of 00:00 on `dateStr` ("YYYY-MM-DD") in the display zone. */
export function zonedStartOfDay(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const asUtc = Date.UTC(y!, m! - 1, d!);
  // The zone's offset at that instant; checked twice so a DST change at
  // midnight (not the case for Manila, but cheap to handle) still lands right.
  let ms = asUtc - offsetMs(asUtc);
  ms = asUtc - offsetMs(ms);
  return ms;
}

function offsetMs(epochMs: number): number {
  const p = zonedParts(epochMs);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wall - Math.floor(epochMs / 1000) * 1000;
}

function timeToMs(time: Time): number {
  if (isUTCTimestamp(time)) return time * 1000;
  if (isBusinessDay(time)) return Date.UTC(time.year, time.month - 1, time.day);
  return Date.parse(`${time}T00:00:00Z`);
}

/**
 * Time-axis labels for lightweight-charts (`timeScale.tickMarkFormatter`).
 * The library places ticks on UTC boundaries; this labels each one with its
 * date or time in the display zone.
 */
export function zonedTickMarkFormatter(time: Time, type: TickMarkType): string {
  const ms = timeToMs(time);
  const p = zonedParts(ms);
  switch (type) {
    case TickMarkType.Year:
      return String(p.year);
    case TickMarkType.Month:
      return MONTHS[p.month - 1]!;
    case TickMarkType.DayOfMonth:
      return String(p.day);
    case TickMarkType.TimeWithSeconds:
      return formatZonedTime(ms, true);
    default:
      return formatZonedTime(ms);
  }
}

/**
 * Crosshair time label for lightweight-charts (`localization.timeFormatter`):
 * "Tue 15 Dec '26 14:00", or the date alone when `showTime` is false.
 */
export function formatZonedCrosshair(time: Time, showTime: boolean, withSeconds = false): string {
  const ms = timeToMs(time);
  const p = zonedParts(ms);
  const date = `${WEEKDAYS[p.weekday]} ${p.day} ${MONTHS[p.month - 1]} '${pad(p.year % 100)}`;
  return showTime ? `${date} ${formatZonedTime(ms, withSeconds)}` : date;
}
