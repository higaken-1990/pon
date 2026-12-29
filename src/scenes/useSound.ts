import { useSyncExternalStore } from 'react'
import { onSoundChange, soundState } from '../sound/audio'

/** 音の様子。waiting は、触るまで鳴らせない時 */
export const useSound = () => useSyncExternalStore(onSoundChange, soundState)
