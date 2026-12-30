-- 招待した端末と、宿題の紙の送り先
CREATE TABLE member (
  -- 招待した人が付ける、端末の名前
  name TEXT PRIMARY KEY,
  -- 招待リンクの合言葉と、招待を受けた端末の印。どちらも、元に戻せない形（SHA-256）だけを残す
  invite TEXT UNIQUE,
  token TEXT UNIQUE,
  made TEXT NOT NULL
) STRICT;
CREATE TABLE discord (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  -- 知っている人は誰でも投稿できる URL。画面の側には渡さない
  url TEXT NOT NULL
) STRICT;
