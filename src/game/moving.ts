// 前の URL から新しい URL へ、遊んだ記録を渡す。記録は URL の # の後ろに付けるので、サーバーには送られない
import { hasPlayed, type CourseProgress } from './growth'
import { parseSaveData, serializeSaveData, type SkillIds } from './save'

const STORAGE_KEY = 'pon'
const MARK = '#hikkoshi='

export const packSave = (text: string) =>
  MARK +
  btoa(String.fromCodePoint(...new TextEncoder().encode(text)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')

function unpackSave(hash: string): string | null {
  try {
    const bytes = atob(hash.slice(MARK.length).replaceAll('-', '+').replaceAll('_', '/'))
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes, (byte) => byte.codePointAt(0) ?? 0))
  } catch {
    return null
  }
}

const anyPlayed = (courses: Readonly<Record<string, CourseProgress>>) => Object.values(courses).some(hasPlayed)

/** 渡された記録を保存する。もうここで遊んでいたら、その記録の方を残す */
export function takeOverSave(skillIds: SkillIds) {
  if (!location.hash.startsWith(MARK)) return
  try {
    const brought = unpackSave(location.hash)
    if (brought !== null && !anyPlayed(parseSaveData(localStorage.getItem(STORAGE_KEY), skillIds).courses))
      localStorage.setItem(STORAGE_KEY, serializeSaveData(parseSaveData(brought, skillIds)))
  } catch {
    // 保存が使えない端末では、引き継げないまま始める
  }
  // 残しておくと、共有した時に記録まで渡る
  history.replaceState(null, '', location.pathname)
}
