-- 朝7時のお知らせの予約。送る時に取り出して消すので、ここにあるのは、まだ送っていない物だけ
CREATE TABLE morning (
  -- 端末の宛先。知っている人だけが、その予約を消せる
  endpoint TEXT NOT NULL,
  -- 遊んだ日（YYYY-MM-DD）。次の日の朝に送る
  day TEXT NOT NULL,
  PRIMARY KEY (endpoint, day)
) STRICT;

-- 合図に付ける署名の鍵。初めて要る時に Worker が作る。送れる相手は上の表の宛先だけなので、同じ所に置く
CREATE TABLE morning_key (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  -- 端末に渡す側
  public TEXT NOT NULL,
  private TEXT NOT NULL
) STRICT;
