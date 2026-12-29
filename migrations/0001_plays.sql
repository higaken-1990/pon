-- 遊んだ記録。1つの端末の1日が1行。body の形は src/record/plays.ts
CREATE TABLE plays (
  device TEXT NOT NULL,
  day TEXT NOT NULL,
  version TEXT NOT NULL,
  body TEXT NOT NULL CHECK (json_valid(body)),
  PRIMARY KEY (device, day)
) STRICT, WITHOUT ROWID;

CREATE INDEX plays_day ON plays (day);
