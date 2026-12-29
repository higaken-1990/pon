import { useEffect, useRef, useState } from 'react'
import { FORMS, NEW_FORM_IDS, OLD_FORM_IDS, type CourseProgress, type FormId } from '../../game/growth'
import { bookText, unmetLabel } from '../../game/lines'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { Snack } from '../../parts/Snack'
import { hush, speak } from '../../sound/voice'

function Label({ form }: { form: FormId }) {
  const label = unmetLabel(form)
  return typeof label === 'string' ? label : <Snack name={label.snack} />
}

/** 会ったポンの図鑑。まだの姿は影で見せ、触ると育て方のヒントを言う。前の育ち方で会ったポンは、別のページに残す */
export function Book({ progress: { met, form }, onClose }: { progress: CourseProgress; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const olds = OLD_FORM_IDS.filter((id) => met.includes(id))
  const [past, setPast] = useState(false)
  const pages = past ? olds : NEW_FORM_IDS
  const [picked, setPicked] = useState<FormId | null>(null)
  const shown = pages.find((id) => id === (picked ?? form)) ?? pages[0]
  useEffect(() => {
    dialog.current?.showModal()
    return hush
  }, [])
  const known = shown !== undefined && met.includes(shown)
  return (
    <dialog ref={dialog} className="book" aria-labelledby="book-title" onClose={onClose}>
      <h2 id="book-title">
        {past ? 'むかしの ポン' : 'ポンずかん'}
        <small>
          {past ? olds.length : `${NEW_FORM_IDS.filter((id) => met.includes(id)).length}/${NEW_FORM_IDS.length}`}
        </small>
      </h2>
      {shown && (
        <div className="shown" data-met={known}>
          <Pon form={shown} pose="stand" holding={null} />
          <p role="status">
            <b>{known ? FORMS[shown].name : '？？？'}</b>
            {bookText(shown, met)}
          </p>
        </div>
      )}
      <ul>
        {pages.map((id) => (
          <li key={id}>
            <button
              type="button"
              data-met={met.includes(id)}
              aria-label={met.includes(id) ? undefined : `まだ あって いない ポン ${bookText(id, met)}`}
              aria-pressed={id === shown}
              onClick={() => {
                setPicked(id)
                void speak(bookText(id, met))
              }}
            >
              <Pon form={id} pose="stand" holding={null} />
              <span>{met.includes(id) ? FORMS[id].name : <Label form={id} />}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="next">
        <InkButton tone="main" onPress={() => dialog.current?.close()}>
          とじる
        </InkButton>
        {olds.length > 0 && (
          <InkButton
            tone="link"
            onPress={() => {
              setPast(!past)
              setPicked(null)
            }}
          >
            {past ? 'いまの ポンずかん' : 'むかしの ポン'}
          </InkButton>
        )}
      </div>
    </dialog>
  )
}
