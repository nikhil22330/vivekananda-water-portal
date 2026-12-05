import { RotationSchedule } from '../types/application';

export const IST_TIMEZONE = 'Asia/Kolkata';

export interface RotationEvaluation {
  isConfigured: boolean;
  isActive: boolean;
  state: 'active' | 'inactive' | 'unconfigured';
  statusText: 'रोटेशन सुरू आहे' | 'रोटेशन बंद आहे';
  startTimestampMs: number | null;
  endTimestampMs: number | null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Parses an Asia/Kolkata (UTC+05:30, no DST) local date and 24-hour time into epoch milliseconds.
 * Returns null if the date or time is empty or invalid (e.g., 2026-02-31).
 */
export function parseIstDateTimeToMs(dateStr: string, timeStr: string): number | null {
  const cleanDate = (dateStr || '').trim();
  const cleanTime = (timeStr || '').trim();
  if (!ISO_DATE_RE.test(cleanDate) || !TIME_24H_RE.test(cleanTime)) {
    return null;
  }

  const [year, month, day] = cleanDate.split('-').map(Number);
  const [hour, minute] = cleanTime.split(':').map(Number);

  // Verify calendar date doesn't roll over (e.g., Feb 30 -> Mar 2)
  const checkUtc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  if (
    checkUtc.getUTCFullYear() !== year ||
    checkUtc.getUTCMonth() !== month - 1 ||
    checkUtc.getUTCDate() !== day
  ) {
    return null;
  }

  // Asia/Kolkata is strictly UTC+05:30 year-round (no daylight saving time)
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0) - (5 * 60 + 30) * 60 * 1000;
  return Number.isFinite(utcMs) ? utcMs : null;
}

/**
 * Validates a rotation schedule submitted by an administrator.
 */
export function validateRotationSchedule(schedule: RotationSchedule): string | null {
  const hasAny = Boolean(
    schedule.startDate.trim() ||
      schedule.startTime.trim() ||
      schedule.endDate.trim() ||
      schedule.endTime.trim()
  );

  // Clearing all fields is permitted to reset to unconfigured (RED)
  if (!hasAny) {
    return null;
  }

  const startMs = parseIstDateTimeToMs(schedule.startDate, schedule.startTime);
  if (startMs === null) {
    return 'कृपया रोटेशन सोडण्याचा वैध दिनांक आणि वेळ निवडा.';
  }

  const endMs = parseIstDateTimeToMs(schedule.endDate, schedule.endTime);
  if (endMs === null) {
    return 'कृपया रोटेशन बंद करण्याचा वैध दिनांक आणि वेळ निवडा.';
  }

  if (endMs <= startMs) {
    return 'रोटेशन बंद करण्याची वेळ ही सोडण्याच्या वेळेनंतरची असणे आवश्यक आहे.';
  }

  return null;
}

/**
 * Evaluates whether rotation is currently active in Asia/Kolkata timezone.
 * - Unconfigured or invalid => RED ("रोटेशन बंद आहे")
 * - nowMs between [startMs, endMs] inclusive => GREEN ("रोटेशन सुरू आहे")
 * - Otherwise => RED ("रोटेशन बंद आहे")
 */
export function evaluateRotationStatus(
  schedule: RotationSchedule | null | undefined,
  nowMs: number = Date.now()
): RotationEvaluation {
  if (!schedule) {
    return {
      isConfigured: false,
      isActive: false,
      state: 'unconfigured',
      statusText: 'रोटेशन बंद आहे',
      startTimestampMs: null,
      endTimestampMs: null,
    };
  }

  const startMs = parseIstDateTimeToMs(schedule.startDate, schedule.startTime);
  const endMs = parseIstDateTimeToMs(schedule.endDate, schedule.endTime);

  if (startMs === null || endMs === null || endMs <= startMs) {
    return {
      isConfigured: false,
      isActive: false,
      state: 'unconfigured',
      statusText: 'रोटेशन बंद आहे',
      startTimestampMs: null,
      endTimestampMs: null,
    };
  }

  const isActive = nowMs >= startMs && nowMs <= endMs;
  return {
    isConfigured: true,
    isActive,
    state: isActive ? 'active' : 'inactive',
    statusText: isActive ? 'रोटेशन सुरू आहे' : 'रोटेशन बंद आहे',
    startTimestampMs: startMs,
    endTimestampMs: endMs,
  };
}

/**
 * Formats an IST date (YYYY-MM-DD) as DD/MM/YYYY.
 */
export function formatIstDateDisplay(dateStr: string): string {
  const clean = (dateStr || '').trim();
  if (!ISO_DATE_RE.test(clean)) return 'निश्चित केलेले नाही';
  const [y, m, d] = clean.split('-');
  return `${d}/${m}/${y}`;
}

/**
 * Formats a 24-hour IST time (HH:mm) into readable 12-hour Marathi + AM/PM label.
 */
export function formatIstTimeDisplay(timeStr: string): string {
  const clean = (timeStr || '').trim();
  if (!TIME_24H_RE.test(clean)) return '—';
  const [hourStr, minStr] = clean.split(':');
  const h24 = Number(hourStr);
  const period = h24 >= 12 ? 'PM' : 'AM';
  const marathiPeriod =
    h24 < 5 ? 'रात्री' : h24 < 12 ? 'सकाळी' : h24 < 17 ? 'दुपारी' : h24 < 20 ? 'सायंकाळी' : 'रात्री';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${marathiPeriod} ${String(h12).padStart(2, '0')}:${minStr} ${period}`;
}

/**
 * Formats the current clock in Asia/Kolkata for display.
 */
export function formatCurrentIstClock(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: IST_TIMEZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(now);
  } catch {
    return now.toISOString();
  }
}

/**
 * Returns current date (YYYY-MM-DD) and time (HH:mm) in Asia/Kolkata timezone.
 */
export function getCurrentIstDateAndTime(now: Date = new Date()): { date: string; time: string } {
  const istMs = now.getTime() + (5 * 60 + 30) * 60 * 1000;
  const ist = new Date(istMs);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` };
}
