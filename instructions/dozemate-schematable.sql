-- =============================================================
-- Medicine Reminder App — Database Schema
-- =============================================================
-- Run these in order: profiles → medicines → reminders → dose_logs


-- -------------------------------------------------------------
-- 1. PROFILES
--    One row per user. Links to your auth provider (e.g. Supabase auth.users).
-- -------------------------------------------------------------
CREATE TABLE profiles (
  id          UUID PRIMARY KEY,               -- matches auth.users.id
  full_name   VARCHAR(255),
  email       VARCHAR(255) UNIQUE NOT NULL,
  timezone    VARCHAR(100) NOT NULL DEFAULT 'UTC', -- e.g. 'Asia/Manila'
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


-- -------------------------------------------------------------
-- 2. MEDICINES
--    One row per prescribed medication per user.
-- -------------------------------------------------------------
CREATE TYPE frequency_code AS ENUM ('QD', 'BID', 'TID', 'QID', 'PRN', 'Q7D');
CREATE TYPE meal_timing     AS ENUM ('with_food', 'empty_stomach', 'any');

CREATE TABLE medicines (
  id           BIGINT         PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id      UUID           NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name         VARCHAR(255) NOT NULL,           -- e.g. 'Amoxicillin'
  dosage       VARCHAR(100),                    -- e.g. '500mg'
  frequency    frequency_code NOT NULL,
  meal_timing  meal_timing    NOT NULL DEFAULT 'any',
  instructions TEXT,                            -- doctor's free-text notes
  start_date   DATE         NOT NULL,
  end_date     DATE,                            -- NULL = indefinite / ongoing
  is_active    BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_medicines_user_id ON medicines(user_id);


-- -------------------------------------------------------------
-- 3. REMINDERS
--    One row per dose time slot.
--    BID = 2 rows, TID = 3 rows, QID = 4 rows, QD/PRN = 1 row.
-- -------------------------------------------------------------
CREATE TABLE reminders (
  id            BIGINT      PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  medicine_id   BIGINT      NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  reminder_time TIME        NOT NULL,           -- e.g. '08:00:00'
  dose_label    VARCHAR(50),                    -- e.g. 'Morning', 'Evening'
  weekly_day    SMALLINT,                       -- 0=Sun .. 6=Sat, only for Q7D
  is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_weekly_day CHECK (weekly_day IS NULL OR weekly_day BETWEEN 0 AND 6)
);

CREATE INDEX idx_reminders_medicine_id ON reminders(medicine_id);


-- -------------------------------------------------------------
-- 4. DOSE LOGS
--    One row per dose event (taken, skipped, or missed).
--    This is the source of truth for adherence and PRN enforcement.
-- -------------------------------------------------------------
CREATE TYPE dose_status AS ENUM ('taken', 'skipped', 'missed');

CREATE TABLE dose_logs (
  id             BIGINT      PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  medicine_id    BIGINT      NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
  reminder_id    BIGINT      REFERENCES reminders(id) ON DELETE SET NULL, -- NULL for PRN
  scheduled_for  TIMESTAMPTZ NOT NULL,          -- exact datetime the dose was due
  taken_at       TIMESTAMPTZ,                   -- when user tapped "taken"; NULL if skipped/missed
  status         dose_status NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dose_logs_medicine_id  ON dose_logs(medicine_id);
CREATE INDEX idx_dose_logs_scheduled_for ON dose_logs(scheduled_for);


-- -------------------------------------------------------------
-- RELATIONSHIPS SUMMARY
--   profiles   (1) ──< (many) medicines
--   medicines  (1) ──< (many) reminders
--   reminders  (1) ──< (many) dose_logs
--   medicines  (1) ──< (many) dose_logs   [direct link for PRN]
-- -------------------------------------------------------------