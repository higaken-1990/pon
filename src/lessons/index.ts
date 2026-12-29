import { eigo3 } from './eigo'
import { kokugo1, kokugo3 } from './kokugo'
import { sansu1, sansu3 } from './sansu'
import type { Course, CourseId } from './types'

/** 全部のコース。id は保存データの名前 */
export const COURSES: Readonly<Record<CourseId, Course>> = {
  '1': sansu1,
  '3': sansu3,
  k1: kokugo1,
  k3: kokugo3,
  e3: eigo3,
}
