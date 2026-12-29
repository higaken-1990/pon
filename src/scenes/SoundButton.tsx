import { HandIcon } from '../parts/HandIcon'
import { InkButton } from '../parts/InkButton'
import { setSoundOn, soundState, wakeAudio } from '../sound/audio'
import { hush } from '../sound/voice'
import { useSound } from './useSound'

const LABELS = { on: 'おと あり', off: 'おと なし', waiting: 'タッチで おと' }

export function SoundButton() {
  const sound = useSound()
  const toggle = () => {
    if (soundState() === 'waiting') void wakeAudio()
    else {
      setSoundOn(soundState() === 'off')
      if (soundState() === 'off') hush()
    }
  }
  return (
    <InkButton tone="link" pressed={sound === 'on'} onPress={toggle}>
      <HandIcon name={sound === 'on' ? 'soundOn' : 'soundOff'} />
      <span className="with-icon">{LABELS[sound]}</span>
    </InkButton>
  )
}
