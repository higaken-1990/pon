// ポンとおやつの絵。1体が1枚の SVG ファイル。部品が多い絵も、ブラウザが1度描いた物を使い回せる
/** 新しい育ち方のポンと、親玉と、金のたまご。前の育ち方のポンは ponArt.tsx */
const PONS = [
  'michella',
  'sakasa',
  'paku',
  'fuku',
  'kado',
  'ami',
  'tebukuro',
  'nagaashi',
  'amiryu',
  'ushiromae',
  'kaburi',
  'gyugyu',
  'mitsukubi',
  'kuchi',
  'berotsumuri',
  'rappa',
  'hoshinomi',
  'kakimachi',
  'tentsunagi',
  'ashidarake',
  'akapen',
  'keshikasu',
  'nerikeshi',
  'daruma',
  'kyojin',
  'kirekawa',
  'tsukiyo',
  'hoshizora',
  'aurora',
  'shirohata',
  'hanamaru',
  'gold-egg',
  'oyadama',
] as const
export type PictureForm = (typeof PONS)[number]
export const isPicture = (form: string): form is PictureForm => PONS.some((name) => name === form)

const FILES = import.meta.glob<string>('./pictures/*.svg', { eager: true, query: '?url', import: 'default' })

/** 絵のファイルの場所。無ければ undefined */
export const pictureUrl = (name: string): string | undefined => FILES[`./pictures/${name}.svg`]

/** 絵の広さ。どの絵も同じ */
export const PICTURE_BOX = { x: -12, y: -16, width: 324, height: 272 }
export const PICTURE_VIEW = '-12 -16 324 272'
