-- 遊びのログ。起きたことの1つが1行。what と detail の形は src/record/log.ts
CREATE TABLE log (
  device TEXT NOT NULL,
  -- その端末で何番目に起きたか。抜けていたら、届かなかった物がある
  n INTEGER NOT NULL,
  -- 端末の時計で、起きた時刻（ミリ秒）
  at INTEGER NOT NULL,
  what TEXT NOT NULL,
  detail TEXT NOT NULL CHECK (json_valid(detail)),
  -- 受け取った日。古い物を消す時は、端末の時計ではなくこれを見る
  received TEXT NOT NULL,
  PRIMARY KEY (device, n)
) STRICT, WITHOUT ROWID;

CREATE INDEX log_received ON log (received);
