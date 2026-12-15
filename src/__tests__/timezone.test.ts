import { describe, expect, it } from "vitest";
import { TickMarkType, type UTCTimestamp } from "lightweight-charts";
import {
  DISPLAY_TIME_ZONE,
  formatZonedCrosshair,
  formatZonedTime,
  zonedDateString,
  zonedParts,
  zonedStartOfDay,
  zonedTickMarkFormatter,
} from "../lib/timezone.ts";
import { formatDate } from "../lib/utils.ts";

// 2026-12-15 20:30:45 UTC is 2026-12-16 04:30:45 in Manila (UTC+8).
const MS = Date.UTC(2026, 11, 15, 20, 30, 45);
const SEC = (MS / 1000) as UTCTimestamp;

describe("display time zone (Philippine Time)", () => {
  it("is Asia/Manila", () => {
    expect(DISPLAY_TIME_ZONE).toBe("Asia/Manila");
  });

  it("reads calendar fields in Manila, crossing the date line from UTC", () => {
    expect(zonedParts(MS)).toEqual({
      year: 2026,
      month: 12,
      day: 16,
      hour: 4,
      minute: 30,
      second: 45,
      weekday: 3, // Wednesday
    });
  });

  it("formats times and dates", () => {
    expect(formatZonedTime(MS)).toBe("04:30");
    expect(formatZonedTime(MS, true)).toBe("04:30:45");
    expect(zonedDateString(new Date(MS))).toBe("2026-12-16");
    expect(formatZonedTime(Date.UTC(2026, 0, 1, 16))).toBe("00:00"); // never "24:00"
  });

  it("finds Manila midnight for a date", () => {
    expect(zonedStartOfDay("2026-12-16")).toBe(Date.UTC(2026, 11, 15, 16));
  });

  it("labels chart ticks and the crosshair in Manila time", () => {
    expect(zonedTickMarkFormatter(SEC, TickMarkType.Time)).toBe("04:30");
    expect(zonedTickMarkFormatter(SEC, TickMarkType.TimeWithSeconds)).toBe("04:30:45");
    expect(zonedTickMarkFormatter(SEC, TickMarkType.DayOfMonth)).toBe("16");
    expect(zonedTickMarkFormatter(SEC, TickMarkType.Month)).toBe("Dec");
    expect(zonedTickMarkFormatter(SEC, TickMarkType.Year)).toBe("2026");
    expect(formatZonedCrosshair(SEC, true)).toBe("Wed 16 Dec '26 04:30");
    expect(formatZonedCrosshair(SEC, false)).toBe("Wed 16 Dec '26");
  });

  it("shows table dates in Manila time", () => {
    expect(formatDate(new Date(MS))).toBe("Dec 16, 04:30 AM");
  });
});
