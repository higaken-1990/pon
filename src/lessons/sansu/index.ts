import type { Course, Operator, Skill } from '../types'
import { makeColumnQuestion, type Mistake } from './column'
import { chigai, hiku, juu, keta, mittsu, nagasa, narabi, tasu, tokei } from './grade1'
import { bai, boxes, rest, shikaku } from './grade3Division'
import { circle, clock, graph, length, sankaku, weight } from './grade3Measure'
import { big, fraction, mul2, shosu } from './grade3Numbers'
import { teachings } from './teachings'

const skill = (id: keyof typeof teachings, make: Skill['make']): Skill => ({ id, teaching: teachings[id], make })

/** 3学期の単元 */
const late = (id: keyof typeof teachings, make: Skill['make']): Skill => ({ ...skill(id, make), late: true })

const column = (id: Mistake, operator: Operator): Skill => skill(id, () => makeColumnQuestion(operator, id))

export const sansu1: Course = {
  id: '1',
  subject: 'sansu',
  grade: 1,
  name: '1年生コース',
  description: '1年生で ならう さんすう',
  skills: [
    skill('tasu', tasu),
    skill('hiku', hiku),
    skill('mittsu', mittsu),
    skill('keta', keta),
    skill('juu', juu),
    skill('tokei', tokei),
    skill('narabi', narabi),
    skill('chigai', chigai),
    skill('nagasa', nagasa),
  ],
}

export const sansu3: Course = {
  id: '3',
  subject: 'sansu',
  grade: 3,
  name: '3年生コース',
  description: '3年生で ならう 算数',
  skills: [
    column('carry', '＋'),
    column('flip', '－'),
    column('borrow', '－'),
    column('mul', '×'),
    skill('clock', clock),
    skill('graph', graph),
    skill('boxes', boxes),
    skill('rest', rest),
    skill('length', length),
    skill('weight', weight),
    skill('fraction', fraction),
    skill('circle', circle),
    skill('big', big),
    skill('bai', bai),
    late('sankaku', sankaku),
    late('shosu', shosu),
    late('mul2', mul2),
    late('shikaku', shikaku),
  ],
}
