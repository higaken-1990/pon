import { useEffect, useRef } from 'react'

/** 字を小さくできる段の数。大きさは design/board.css の [data-fit] */
export const FIT_STEPS = 6

/** 枠に入っているかの調べ方。data-measure に書く。どれも、横のはみ出しは調べる */
const SPILLS: Readonly<Record<string, (each: HTMLElement) => boolean>> = {
  /** 高さも決まっている物 */
  both: (each) => each.scrollHeight > each.clientHeight + 1,
  /** まわりより小さく収まるはずの物（ボタンの字、筆算） */
  inside: (each) => {
    const { clientHeight = 0, clientWidth = 0 } = each.parentElement ?? {}
    return each.offsetHeight > clientHeight - 8 || each.offsetLeft + each.offsetWidth > clientWidth - 6
  },
  /** 上から積んだ行 */
  stack: (each) => {
    const last = [...each.querySelectorAll<HTMLElement>(':scope > li')].at(-1)
    return last !== undefined && last.offsetTop + last.offsetHeight > each.clientHeight + 1
  },
}

const spills = (box: HTMLElement) => {
  // 回転や手描きの線のはみ出しを数えないように、置いた大きさで比べる
  const last = box.lastElementChild
  return (
    (last instanceof HTMLElement && last.offsetTop + last.offsetHeight > box.clientHeight + 1) ||
    [...box.querySelectorAll<HTMLElement>('[data-measure]')].some(
      (each) => each.scrollWidth > each.clientWidth + 1 || SPILLS[each.dataset.measure ?? '']?.(each),
    )
  )
}

/** 中身が枠に入りきらない時、字を1段ずつ小さくする。枠は動かさない。content は中身が変わった目印 */
export function useFit<T extends HTMLElement>(content: unknown) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const box = ref.current
    if (!box) return
    const fit = () => {
      for (let step = 0; step < FIT_STEPS; step++) {
        box.dataset.fit = String(step)
        if (!spills(box)) return
      }
    }
    const watcher = new ResizeObserver(fit)
    watcher.observe(box)
    fit()
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      watcher.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [content])
  return ref
}
