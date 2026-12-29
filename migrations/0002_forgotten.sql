-- 「やめて、記録を消す」を押した端末。消した後に着いた送信を、受け口が入れないために持つ。log と同じ日数で消す
CREATE TABLE forgotten (
  device TEXT PRIMARY KEY,
  -- 消すように頼まれた日
  received TEXT NOT NULL
) STRICT, WITHOUT ROWID;

CREATE INDEX forgotten_received ON forgotten (received);
