import { Time, isUTCTimestamp, isBusinessDay } from "lightweight-charts";
import { formatZonedTime, zonedParts } from "../../timezone.ts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function convertTime(t: Time): number {
  if (isUTCTimestamp(t)) return t * 1000;
  if (isBusinessDay(t)) return new Date(t.year, t.month, t.day).valueOf();
  const parts = t.split("-").map(Number);
  return new Date(parts[0]!, parts[1]!, parts[2]!).valueOf();
}

export function displayTime(time: Time): string {
  if (typeof time === "string") return time;
  const date = isBusinessDay(time)
    ? new Date(time.year, time.month, time.day)
    : new Date(time * 1000);
  return date.toLocaleDateString();
}

export function formattedDateAndTime(timestamp: number | undefined): [string, string] {
  if (!timestamp) return ["", ""];
  // Shown in the app's display zone (Philippine Time), like the time axis.
  const p = zonedParts(timestamp);
  const month = MONTHS[p.month - 1];
  const formattedDate = `${String(p.day).padStart(2, "0")} ${month} ${p.year}`;
  return [formattedDate, formatZonedTime(timestamp)];
}
