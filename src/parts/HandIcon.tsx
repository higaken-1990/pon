// ボタンの字に添える、手描きの小さな絵
const DRAWINGS = {
  /** 出口 */
  leave: 'M10.4 4.2 4.4 4.5 4 19.4 10.6 20M9 12.3 20 11.8M15.8 7.4 20.3 11.8 15.6 16.4',
  soundOn: 'M3.6 9.3 7.4 9 12 5 12.3 19.2 7.6 15.2 3.8 15ZM15.4 9Q17.6 12 15.2 15.2M18 6.4Q21.9 12 17.7 17.8',
  soundOff: 'M3.6 9.3 7.4 9 12 5 12.3 19.2 7.6 15.2 3.8 15ZM15.6 9.3 20.7 14.8M20.4 9 15.4 15.1',
}

export const HandIcon = ({ name }: { name: keyof typeof DRAWINGS }) => (
  <svg className="hand-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={DRAWINGS[name]} />
  </svg>
)
