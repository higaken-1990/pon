// 出題の順番。まだ教えていない種類を先に、教え終わった種類は後でもう一度出す
import { take } from '../lessons/random'
import type { Skill } from '../lessons/types'

export type Order = { readonly waiting: readonly Skill[]; readonly last?: Skill }

export const newOrder = (): Order => ({ waiting: [] })

function arrange(skills: readonly Skill[], known: readonly string[]): Skill[] {
  const shuffled = take(skills, skills.length)
  const unknown = shuffled.filter((skill) => !known.includes(skill.id))
  const queue = [
    ...unknown.filter((skill) => !skill.late),
    ...unknown.filter((skill) => skill.late),
    ...shuffled.filter((skill) => known.includes(skill.id)),
  ]
  // 初めて遊ぶ時は、いちばんやさしい最初の種類から
  const [first] = skills
  return known.length === 0 && first ? [first, ...queue.filter((skill) => skill !== first)] : queue
}

/** 次の種類を1つ引く。一巡するまで同じ種類は出さず、配り直しても続けない */
export function drawSkill(order: Order, skills: readonly Skill[], known: readonly string[]) {
  const [skill, ...waiting] = order.waiting.length ? order.waiting : arrange(skills, known)
  if (!skill) throw new Error('出す問題の種類が無い')
  const [next, ...rest] = waiting
  if (skill !== order.last || !next) return { skill, order: { waiting, last: skill } }
  return { skill: next, order: { waiting: [...rest, skill], last: next } }
}
