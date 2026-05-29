# Medicine reminder app — database schema reference

This document explains the structure, purpose, and logic behind each table in the medicine reminder app database. Keep this as a reference when building queries, scheduling logic, or new features.

---

## Table overview

```
profiles
  └── medicines        (one user → many medications)
        └── reminders  (one medication → many dose time slots)
              └── dose_logs  (one slot → many daily log entries)
        └── dose_logs  (direct link for PRN — no reminder row)
```

---

## profiles

Stores one row per user. The `id` should match your auth provider's user ID (e.g. Supabase `auth.users.id`).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid | Primary key — matches auth user ID |
| `full_name` | varchar | Display name |
| `email` | varchar | Unique |
| `timezone` | varchar | e.g. `Asia/Manila` — **required** for computing correct local reminder times |
| `created_at` | timestamptz | Auto-set on insert |

> **Why timezone?** All `reminder_time` values in the `reminders` table are stored as plain `TIME` (e.g. `08:00`). Without the user's timezone, the backend cannot convert that to the correct UTC timestamp for push notifications.

---

## medicines

One row per prescribed medication per user.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint | Primary key — auto-generated |
| `user_id` | uuid | → `profiles.id` |
| `name` | varchar | Drug name — e.g. `Amoxicillin` |
| `dosage` | varchar | e.g. `500mg` — stored separately from name for display flexibility |
| `frequency` | enum | `QD` \| `BID` \| `TID` \| `QID` \| `PRN` \| `Q7D` |
| `meal_timing` | enum | `with_food` \| `empty_stomach` \| `any` |
| `instructions` | text | Doctor's free-text notes shown to the user |
| `start_date` | date | When reminders begin firing |
| `end_date` | date | When reminders stop — `NULL` means indefinite/ongoing |
| `is_active` | boolean | Soft delete / pause — set to `false` instead of deleting |
| `created_at` | timestamptz | Auto-set on insert |

### Frequency codes

| Code | Meaning | Doses/day |
|---|---|---|
| `QD` | Once daily | 1 |
| `BID` | Twice daily (every 12 hrs) | 2 |
| `TID` | Three times daily (every 8 hrs) | 3 |
| `QID` | Four times daily (every 6 hrs) | 4 |
| `PRN` | As needed | 0 (user logs manually) |
| `Q7D` | Once weekly | 1 (on a specific day) |

### Meal timing behaviour

| Value | Reminder offset |
|---|---|
| `with_food` | Fire +15 min after meal window opens |
| `empty_stomach` | Fire −30 min before meal window opens |
| `any` | Fire at exact `reminder_time`, no offset |

---

## reminders

One row per **dose time slot** for a medication. This is NOT one row per medication — it is one row per scheduled time within the day.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint | Primary key — auto-generated |
| `medicine_id` | bigint | → `medicines.id` |
| `reminder_time` | time | e.g. `08:00:00` — local time, combined with user timezone at runtime |
| `dose_label` | varchar | Human-readable label shown in notification — e.g. `Morning`, `Evening` |
| `weekly_day` | smallint | `0`=Sun … `6`=Sat — only set for `Q7D`, `NULL` for all others |
| `is_active` | boolean | Disable a single dose slot without deleting or stopping the whole medication |
| `created_at` | timestamptz | Auto-set on insert |

### How many rows to insert per frequency

When a user adds a medication, insert reminder rows as follows:

| Frequency | Rows to insert | Example times |
|---|---|---|
| `QD` | 1 | `08:00` |
| `BID` | 2 | `08:00`, `20:00` |
| `TID` | 3 | `07:00`, `15:00`, `23:00` |
| `QID` | 4 | `06:00`, `12:00`, `18:00`, `00:00` |
| `PRN` | 1 | Any time — used only as a config anchor, no auto-fire |
| `Q7D` | 1 | e.g. `09:00` on `weekly_day = 1` (Monday) |

> **QID sleep mode:** If the user enables sleep mode, shift the `00:00` dose to just after their `sleep_end` time (default `07:00`). Update the row's `reminder_time` accordingly — do not add a new row.

---

## dose_logs

One row per dose event. Written every time a user taps "taken", "skip", or when the system marks a dose as missed.

| Column | Type | Notes |
|---|---|---|
| `id` | bigint | Primary key — auto-generated |
| `medicine_id` | bigint | → `medicines.id` |
| `reminder_id` | bigint | → `reminders.id` — `NULL` for PRN doses (no reminder slot) |
| `scheduled_for` | timestamptz | Exact UTC datetime the dose was due |
| `taken_at` | timestamptz | When user confirmed — `NULL` if skipped or missed |
| `status` | enum | `taken` \| `skipped` \| `missed` |
| `created_at` | timestamptz | Auto-set on insert |

### Status definitions

| Status | Meaning |
|---|---|
| `taken` | User tapped "taken" — `taken_at` is set |
| `skipped` | User tapped "skip" — intentional, `taken_at` is `NULL` |
| `missed` | System auto-marked after a grace period — `taken_at` is `NULL` |

### PRN enforcement queries

Use `dose_logs` to enforce PRN rules before allowing a new dose:

```sql
-- Count doses taken today
SELECT COUNT(*) FROM dose_logs
WHERE medicine_id = $1
  AND status = 'taken'
  AND taken_at >= CURRENT_DATE
  AND taken_at < CURRENT_DATE + INTERVAL '1 day';

-- Time since last dose
SELECT taken_at FROM dose_logs
WHERE medicine_id = $1
  AND status = 'taken'
ORDER BY taken_at DESC
LIMIT 1;
```

### Adherence query

```sql
-- Adherence rate for a medication over the last 30 days
SELECT
  COUNT(*) FILTER (WHERE status = 'taken')  AS taken,
  COUNT(*) FILTER (WHERE status = 'missed') AS missed,
  COUNT(*) FILTER (WHERE status = 'skipped') AS skipped,
  COUNT(*) AS total
FROM dose_logs
WHERE medicine_id = $1
  AND scheduled_for >= NOW() - INTERVAL '30 days';
```

---

## Common queries

### Get all active reminders for today (for a user)

```sql
SELECT
  r.id            AS reminder_id,
  m.name,
  m.dosage,
  m.frequency,
  m.meal_timing,
  r.reminder_time,
  r.dose_label,
  r.weekly_day
FROM reminders r
JOIN medicines m ON m.id = r.medicine_id
WHERE m.user_id   = $1               -- profiles.id
  AND m.is_active = TRUE
  AND r.is_active = TRUE
  AND (m.end_date IS NULL OR m.end_date >= CURRENT_DATE)
  AND m.start_date <= CURRENT_DATE
  AND (m.frequency != 'Q7D' OR r.weekly_day = EXTRACT(DOW FROM CURRENT_DATE));
```

### Check if a dose was already logged today

```sql
SELECT id FROM dose_logs
WHERE reminder_id = $1
  AND scheduled_for::date = CURRENT_DATE
LIMIT 1;
```

---

## Notes for future features

- **Snooze:** Add a `snoozed_until` timestamptz column to `dose_logs` to track when the user snoozed a reminder.
- **Monthly frequency (Q30D):** Add `Q30D` to the `frequency_code` enum. Store a `monthly_day` smallint (1–28) on `reminders` alongside `weekly_day`.
- **Multiple profiles / caregiver mode:** Add a `managed_by` bigint column to `profiles` referencing another profile — a caregiver can then manage medications for a dependent.
- **Push notification tokens:** Add a `push_token` varchar to `profiles` to store FCM or APNs device tokens for server-side push notifications.