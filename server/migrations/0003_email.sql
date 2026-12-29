-- Log in with a code by email.
-- mail: the address this person has proved to own, in small letters. It joins the two ways to log in: Google and email.
ALTER TABLE users ADD COLUMN mail TEXT;
UPDATE users SET mail = lower(email) WHERE email <> '' AND id = (SELECT MIN(u.id) FROM users u WHERE lower(u.email) = lower(users.email));
CREATE UNIQUE INDEX users_mail ON users(mail);
-- One row for each email with a code. The address itself is not kept here, only its fingerprint. Rows go after a day.
CREATE TABLE mails (
  id TEXT PRIMARY KEY,
  who TEXT NOT NULL,              -- fingerprint of the address
  lock TEXT NOT NULL,             -- fingerprint of the asking phone's key
  code TEXT NOT NULL,             -- fingerprint of the code
  tries INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX mails_who ON mails(who, at);
CREATE INDEX mails_at ON mails(at);
