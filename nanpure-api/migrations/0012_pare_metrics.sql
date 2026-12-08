-- Cumulative metric counters for PareAsobi analytics (privacy policy updated 2026-12-09).
-- pare_metric_total and pare_metric_record hold only aggregate numbers: no dates and no
-- visitor/session/play identifiers, so they are kept beyond the 90-day daily window.
-- pare_metric_daily and pare_metric_dedupe are day-scoped and deleted after 90 days,
-- like the other daily analytics tables. Dedupe stores only a hash of the per-play ID.
CREATE TABLE IF NOT EXISTS pare_metric_total (
  game TEXT NOT NULL,
  metric TEXT NOT NULL,
  segment TEXT NOT NULL DEFAULT 'all',
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(game,metric,segment)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS pare_metric_record (
  game TEXT NOT NULL,
  metric TEXT NOT NULL,
  value INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(game,metric)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS pare_metric_daily (
  day TEXT NOT NULL,
  game TEXT NOT NULL,
  metric TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day,game,metric)
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS pare_metric_dedupe (
  day TEXT NOT NULL,
  game TEXT NOT NULL,
  metric TEXT NOT NULL,
  play TEXT NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY(day,game,metric,play)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS pare_metric_daily_day ON pare_metric_daily(day,game);
CREATE INDEX IF NOT EXISTS pare_metric_dedupe_day ON pare_metric_dedupe(day,game);
