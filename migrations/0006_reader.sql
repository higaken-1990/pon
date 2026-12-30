-- 記録のまとめ（/api/report）を読んでよい相手。鍵は相手が作り、ここには元に戻せない形（SHA-256）だけを置く
CREATE TABLE reader (
  name TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE
) STRICT;
