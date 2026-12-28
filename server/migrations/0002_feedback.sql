-- Messages riders send with the Send feedback button. No name, no account and no location. Deleted after 180 days.
CREATE TABLE feedback (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,            -- when, in milliseconds
  kind TEXT NOT NULL,             -- bug, idea or other
  text TEXT NOT NULL,
  app TEXT NOT NULL DEFAULT '',   -- app version and Android, iPhone or web
  lang TEXT NOT NULL DEFAULT ''
);
CREATE INDEX feedback_at ON feedback(at);
