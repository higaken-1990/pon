-- Discord の「/きゃろ」。key は、Discord から来たと確かめる公開鍵。channel は、答えてよいチャンネル
CREATE TABLE kyaro (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  key TEXT NOT NULL,
  channel TEXT NOT NULL
) STRICT;
