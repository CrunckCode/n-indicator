-- One row for each person who signed in. No password is kept.
CREATE TABLE users (
  id TEXT PRIMARY KEY,            -- our own random number for the person
  google TEXT NOT NULL UNIQUE,    -- Google's number for the person
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  data TEXT NOT NULL DEFAULT '',  -- saved trips, home, work and settings, as JSON
  rev INTEGER NOT NULL DEFAULT 0, -- goes up by one with each save
  made INTEGER NOT NULL,
  day INTEGER NOT NULL DEFAULT 0, -- saves are counted for each day, to stop a flood
  saves INTEGER NOT NULL DEFAULT 0
);
-- One row for each phone that is signed in. Only a fingerprint (hash) of its key is kept.
CREATE TABLE sessions (key TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, till INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX sessions_user ON sessions(user);
CREATE INDEX sessions_till ON sessions(till);
-- Codes that carry a sign in from the browser back to the app. They work once, for five minutes.
CREATE TABLE codes (code TEXT PRIMARY KEY, google TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, lock TEXT NOT NULL, till INTEGER NOT NULL) WITHOUT ROWID;
