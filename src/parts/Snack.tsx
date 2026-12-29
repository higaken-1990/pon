import { PICTURE_BOX, PICTURE_VIEW, pictureUrl } from './pictures'

/** 育つ時にもらう おやつ */
export const Snack = ({ name }: { name: 'ito' | 'kigurumi' | 'mic' | 'enpitsu' | 'keshigomu' }) => (
  <svg viewBox={PICTURE_VIEW} aria-hidden="true">
    <image {...PICTURE_BOX} href={pictureUrl(`snack-${name}`)} />
  </svg>
)
