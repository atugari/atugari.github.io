-- One row per JST day and rotating anonymous browser. No cross-day key.
-- gap=31 means no play in the previous 30 days, age=8 means day 8 or later.
CREATE TABLE IF NOT EXISTS hanabi_play_day (
  day TEXT NOT NULL,
  visitor TEXT NOT NULL,
  gap INTEGER NOT NULL CHECK(gap BETWEEN 1 AND 31),
  age INTEGER NOT NULL CHECK(age BETWEEN 0 AND 8),
  previous_skills INTEGER NOT NULL CHECK(previous_skills BETWEEN 0 AND 121),
  previous_rebirth INTEGER NOT NULL CHECK(previous_rebirth IN(0,1)),
  skills INTEGER NOT NULL CHECK(skills BETWEEN previous_skills AND 121),
  rebirth INTEGER NOT NULL CHECK(rebirth BETWEEN previous_rebirth AND 1),
  elapsed INTEGER NOT NULL CHECK(elapsed BETWEEN 0 AND 86400000),
  PRIMARY KEY(day,visitor)
) WITHOUT ROWID;
