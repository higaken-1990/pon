import { useEffect, useState, type RefObject } from 'react'

export type Size = { w: number; h: number }

/** 置かれた親の大きさ。回転や拡大の前の大きさなので、手描きの線をぴったり重ねられる */
export function useParentSize(ref: RefObject<Element | null>): Size | null {
  const [size, setSize] = useState<Size | null>(null)
  useEffect(() => {
    const parent = ref.current?.parentElement
    if (!parent) return
    const watcher = new ResizeObserver(() => setSize({ w: parent.offsetWidth, h: parent.offsetHeight }))
    watcher.observe(parent, { box: 'border-box' })
    return () => watcher.disconnect()
  }, [ref])
  return size
}
