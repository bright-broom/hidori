-- 1 なら、回答を幹事と本人にだけ返す。前からの日程は 0 のまま変わらない。
ALTER TABLE events ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
