/**
 * scheduler.ts
 * Scheduling logic aligned to the DoseMate database schema.
 * 
 * Key design decisions:
 *  - Reminder times come from the `reminders` table (already inserted with correct slots).
 *  - This module computes *when* to fire and validates PRN rules against `dose_logs`.
 *  - Meal offset is applied at runtime based on `meal_timing` enum, not stored.
 *  - Sleep mode shifting is done at INSERT time on the reminders table, not here.
 *  - All times stored as UTC in the DB; user timezone (from profiles.timezone) is
 *    passed in to convert local reminder_time → UTC for scheduling.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types aligned to DB schema
// ─────────────────────────────────────────────────────────────────────────────

export type FrequencyCode = "QD" | "BID" | "TID" | "QID" | "PRN" | "Q7D";
export type MealTiming = "with_food" | "empty_stomach" | "any";
export type DoseStatus = "taken" | "skipped" | "missed";

/** Mirrors the `medicines` table row (relevant fields) */
export interface Medicine {
  id: number;
  name: string;
  frequency: FrequencyCode;
  meal_timing: MealTiming;
  start_date: string;   // "YYYY-MM-DD"
  end_date: string | null;
  is_active: boolean;
}

/** Mirrors the `reminders` table row */
export interface Reminder {
  id: number;
  medicine_id: number;
  reminder_time: string;      // "HH:MM:SS" or "HH:MM" — local time
  dose_label: string | null;
  weekly_day: number | null;  // 0=Sun..6=Sat, only for Q7D
  is_active: boolean;
}

/** Mirrors the `dose_logs` table row (relevant fields for PRN check) */
export interface DoseLog {
  id: number;
  medicine_id: number;
  reminder_id: number | null;
  scheduled_for: string;  // ISO 8601 UTC
  taken_at: string | null;
  status: DoseStatus;
}

/** PRN config not in DB — pass separately */
export interface PrnConfig {
  maxDosesPerDay?: number;
  minIntervalHours?: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Parse "HH:MM" or "HH:MM:SS" → { h, m } */
function parseTime(t: string): { h: number; m: number } {
  const [h, m] = t.split(":").map(Number);
  return { h, m };
}

/**
 * Meal offset in minutes applied at runtime.
 * with_food   → +15 min after meal window
 * empty_stomach → -30 min before meal window
 * any         → 0 (no offset)
 */
function mealOffsetMinutes(mealTiming: MealTiming): number {
  if (mealTiming === "with_food") return 15;
  if (mealTiming === "empty_stomach") return -30;
  return 0;
}

/**
 * Build a Date from a date string + local HH:MM time + user timezone offset.
 * Because we cannot rely on Intl.DateTimeFormat toZonedTime in plain TS,
 * we use a best-effort local approach:
 * Pass userTimezone only for display/logging — actual UTC computation should
 * be done server-side or via date-fns-tz in a richer environment.
 * Here we create a local Date and note the timezone assumption.
 */
function buildLocalDate(dateStr: string, timeStr: string, offsetMinutes: number): Date {
  const { h, m } = parseTime(timeStr);
  const [year, month, day] = dateStr.split("-").map(Number);
  // Construct in local (browser) time, then shift by meal offset
  const d = new Date(year, month - 1, day, h, m + offsetMinutes, 0, 0);
  return d;
}

/** Format a Date to "HH:MM" for display */
function formatHHMM(d: Date): string {
  return d.toTimeString().slice(0, 5);
}

/** Get YYYY-MM-DD from Date in local time */
function toDateStr(d: Date): string {
  return d.toLocaleDateString("sv-SE"); // sv-SE gives ISO format
}

/** Get day-of-week (0=Sun..6=Sat) from YYYY-MM-DD string */
function dowFromDateStr(dateStr: string): number {
  const [y, mo, d] = dateStr.split("-").map(Number);
  return new Date(y, mo - 1, d).getDay();
}

// ─────────────────────────────────────────────────────────────────────────────
// Core functions
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Compute all scheduled dose timestamps for a given day.
 * 
 * Reminder rows come from the DB (already computed and stored).
 * This function converts those time strings to full Date objects,
 * applies meal offset, and filters for the relevant day (Q7D check).
 * 
 * @param medicine  - The medicine row from DB
 * @param reminders - All active reminder rows for this medicine
 * @param dateStr   - Target date "YYYY-MM-DD"
 * @returns Sorted array of Date objects for that day
 */
export function getDoseTimesForDay(
  medicine: Medicine,
  reminders: Reminder[],
  dateStr: string
): Date[] {
  if (medicine.frequency === "PRN") return [];

  // Validate medicine is active and within range
  if (!medicine.is_active) return [];
  if (medicine.start_date > dateStr) return [];
  if (medicine.end_date && medicine.end_date < dateStr) return [];

  const offset = mealOffsetMinutes(medicine.meal_timing);
  const dayOfWeek = dowFromDateStr(dateStr);

  const times: Date[] = [];

  for (const reminder of reminders) {
    if (!reminder.is_active) continue;

    // Q7D: only fire on the correct day of week
    if (medicine.frequency === "Q7D") {
      if (reminder.weekly_day !== dayOfWeek) continue;
    }

    const d = buildLocalDate(dateStr, reminder.reminder_time, offset);
    times.push(d);
  }

  return times.sort((a, b) => a.getTime() - b.getTime());
}

/**
 * Find the next upcoming reminder after a given timestamp.
 * Walks forward up to 8 days calling getDoseTimesForDay.
 * 
 * @param medicine       - The medicine row from DB
 * @param reminders      - All active reminder rows for this medicine
 * @param fromTimestamp  - Unix ms to start searching from
 * @returns Next reminder Date or null if none found within 8 days
 */
export function getNextReminder(
  medicine: Medicine,
  reminders: Reminder[],
  fromTimestamp: number
): Date | null {
  if (medicine.frequency === "PRN") return null;

  const start = new Date(fromTimestamp);

  for (let i = 0; i < 8; i++) {
    const check = new Date(start);
    check.setDate(check.getDate() + i);
    const dateStr = toDateStr(check);

    const dayTimes = getDoseTimesForDay(medicine, reminders, dateStr);
    const next = dayTimes.find(d => d.getTime() > fromTimestamp);
    if (next) return next;
  }

  return null;
}

/**
 * Validate whether a PRN dose can be taken right now.
 * Uses dose_logs rows (already fetched from DB for today).
 * 
 * @param config          - PRN constraints (maxDosesPerDay, minIntervalHours)
 * @param todayDoseLogs   - dose_logs rows for this medicine today (status = 'taken')
 * @param nowTimestamp    - Current Unix ms
 * @returns { allowed: true } or { allowed: false, reason: string }
 */
export function canTakePRN(
  config: PrnConfig,
  todayDoseLogs: DoseLog[],
  nowTimestamp: number
): { allowed: boolean; reason?: string } {
  const takenLogs = todayDoseLogs.filter(l => l.status === "taken" && l.taken_at !== null);

  // Check daily cap
  if (config.maxDosesPerDay !== undefined && takenLogs.length >= config.maxDosesPerDay) {
    return {
      allowed: false,
      reason: `Daily limit of ${config.maxDosesPerDay} doses reached`,
    };
  }

  // Check min interval since last dose
  if (config.minIntervalHours !== undefined && takenLogs.length > 0) {
    const lastTaken = takenLogs
      .map(l => new Date(l.taken_at!).getTime())
      .reduce((max, t) => Math.max(max, t), 0);

    const nextAvailable = lastTaken + config.minIntervalHours * 3_600_000;

    if (nowTimestamp < nextAvailable) {
      const nextDate = new Date(nextAvailable);
      return {
        allowed: false,
        reason: `Too soon — next dose available at ${formatHHMM(nextDate)}`,
      };
    }
  }

  return { allowed: true };
}

/**
 * Helper: given a medicine and its reminders, generate the reminder rows
 * that should be inserted into the DB when a user adds a new medicine.
 * 
 * Returns an array of partial Reminder objects (without id/created_at).
 * Pass firstDoseTime as the anchor "HH:MM" from user input.
 * 
 * @param medicineId    - The newly inserted medicine's id
 * @param frequency     - FrequencyCode
 * @param firstDoseTime - Anchor time "HH:MM"
 * @param weeklyDay     - Required for Q7D (0=Sun..6=Sat)
 * @param sleepEnd      - For QID sleep mode, shift midnight dose to this time "HH:MM"
 */
export function buildReminderRows(
  medicineId: number,
  frequency: FrequencyCode,
  firstDoseTime: string,
  weeklyDay?: number,
  sleepEnd?: string
): Omit<Reminder, "id" | "is_active">[] {
  const { h, m } = parseTime(firstDoseTime);

  const padTime = (hours: number, mins: number): string => {
    const normalizedH = ((hours % 24) + 24) % 24;
    return `${String(normalizedH).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
  };

  const LABELS: Record<number, string> = {
    0: "Morning",
    1: "Afternoon",
    2: "Evening",
    3: "Night",
  };

  switch (frequency) {
    case "QD":
      return [{ medicine_id: medicineId, reminder_time: padTime(h, m), dose_label: "Daily", weekly_day: null }];

    case "BID":
      return [0, 1].map(i => ({
        medicine_id: medicineId,
        reminder_time: padTime(h + i * 12, m),
        dose_label: i === 0 ? "Morning" : "Evening",
        weekly_day: null,
      }));

    case "TID":
      return [0, 1, 2].map(i => ({
        medicine_id: medicineId,
        reminder_time: padTime(h + i * 8, m),
        dose_label: LABELS[i] ?? `Dose ${i + 1}`,
        weekly_day: null,
      }));

    case "QID": {
      const rows = [0, 1, 2, 3].map(i => {
        let doseH = h + i * 6;
        let timeStr = padTime(doseH, m);

        // Sleep mode: shift midnight-ish dose to sleepEnd
        if (sleepEnd && doseH % 24 >= 22 || (doseH % 24 >= 0 && i === 3)) {
          const { h: seH, m: seM } = parseTime(sleepEnd ?? "07:00");
          timeStr = padTime(seH, seM);
        }

        return {
          medicine_id: medicineId,
          reminder_time: timeStr,
          dose_label: LABELS[i] ?? `Dose ${i + 1}`,
          weekly_day: null as number | null,
        };
      });
      return rows;
    }

    case "PRN":
      return [{ medicine_id: medicineId, reminder_time: padTime(h, m), dose_label: "As Needed", weekly_day: null }];

    case "Q7D":
      return [{
        medicine_id: medicineId,
        reminder_time: padTime(h, m),
        dose_label: "Weekly",
        weekly_day: weeklyDay ?? 0,
      }];

    default:
      return [];
  }
}

/*
Usage Example:

// 1. User adds Amoxicillin — build reminder rows for DB insert:
const rows = buildReminderRows(42, "TID", "07:00");
// → [{ medicine_id: 42, reminder_time: "07:00", dose_label: "Morning", weekly_day: null },
//    { medicine_id: 42, reminder_time: "15:00", dose_label: "Afternoon", weekly_day: null },
//    { medicine_id: 42, reminder_time: "23:00", dose_label: "Evening", weekly_day: null }]

// 2. Get today's dose times (after fetching from DB):
const medicine: Medicine = { id: 42, name: "Amoxicillin", frequency: "TID", meal_timing: "with_food", ... };
const reminders: Reminder[] = [/* fetched from DB *\/];
const today = new Date().toLocaleDateString("sv-SE");
const doses = getDoseTimesForDay(medicine, reminders, today);

// 3. Get next upcoming dose:
const next = getNextReminder(medicine, reminders, Date.now());
console.log(next?.toLocaleString());

// 4. PRN check before allowing dose:
const todayLogs: DoseLog[] = [/* fetched from DB for today *\/];
const result = canTakePRN({ maxDosesPerDay: 4, minIntervalHours: 4 }, todayLogs, Date.now());
if (!result.allowed) console.warn(result.reason);
*/
