-- 招待した子と、遊びのログの端末の番号の結びつき。遊んだ翌朝に、Discord で名前を呼んでほめるために持つ
CREATE TABLE player (
  -- member の name
  name TEXT PRIMARY KEY,
  -- log の device
  device TEXT NOT NULL UNIQUE,
  -- 最後にほめた、遊んだ日（YYYY-MM-DD）。同じ朝に2通送らないために持つ
  cheered TEXT
) STRICT;
-- ほめる時に出す、きゃろの顔の絵の URL。無ければ、ウェブフックの絵のまま
ALTER TABLE discord ADD COLUMN face TEXT;
