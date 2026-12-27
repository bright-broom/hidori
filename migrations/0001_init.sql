-- data と private は端末で暗号化した文字列。サーバーは中身を読めない。
CREATE TABLE events (
  id TEXT PRIMARY KEY,
  admin_hash TEXT NOT NULL,
  data TEXT NOT NULL,
  private TEXT,
  rev INTEGER NOT NULL DEFAULT 1,
  closed INTEGER NOT NULL DEFAULT 0,
  deadline_at INTEGER,
  updated_at INTEGER NOT NULL
);
CREATE TABLE answers (
  event_id TEXT NOT NULL,
  id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (event_id, id)
);
CREATE INDEX events_updated ON events(updated_at);
