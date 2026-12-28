const HIRAGANA: Record<string, string> = {
  数字: 'すうじ',
  計算: 'けいさん',
  数: 'かず',
  方: 'かた',
  行: 'ぎょう',
  顔: 'かお',
  考: 'かんが',
  者: 'もの',
}

/** 1年生コースで、1年生では習わない漢字をひらがなにする */
export const forFirstGrade = (text: string) =>
  text.replace(/数字|計算|[数方行顔考者]/g, (word) => HIRAGANA[word] ?? word)
