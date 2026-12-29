import { useEffect, useRef, useState } from 'react'
import { FORM_IDS, FORMS, type CourseProgress, type FormId } from '../../game/growth'
import { bookText, unmetLabel } from '../../game/lines'
import { InkButton } from '../../parts/InkButton'
import { Pon } from '../../parts/Pon'
import { Fish, Thing } from '../../parts/Thing'
import { hush, speak } from '../../sound/voice'

function Label({ form }: { form: FormId }) {
  const label = unmetLabel(form)
  if (typeof label === 'string') return label
  return label.snack === 'fish' ? <Fish /> : <Thing name="たこやき" />
}

/** 会ったポンの図鑑。まだの姿は影で見せ、触ると育て方のヒントを言う */
export function Book({ progress: { met, form }, onClose }: { progress: CourseProgress; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState(form)
  useEffect(() => {
    dialog.current?.showModal()
    return hush
  }, [])
  const known = met.includes(shown)
  const text = bookText(shown, met)
  return (
    <dialog ref={dialog} className="book" aria-labelledby="book-title" onClose={onClose}>
      <h2 id="book-title">
        ポンずかん
        <small>
          {met.length}/{FORM_IDS.length}
        </small>
      </h2>
      <div className="shown" data-met={known}>
        <Pon form={shown} pose="stand" holding={null} />
        <p role="status">
          <b>{known ? FORMS[shown].name : '？？？'}</b>
          {text}
        </p>
      </div>
      <ul>
        {FORM_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              data-met={met.includes(id)}
              aria-label={met.includes(id) ? undefined : `まだ あって いない ポン ${bookText(id, met)}`}
              aria-pressed={id === shown}
              onClick={() => {
                setShown(id)
                void speak(bookText(id, met))
              }}
            >
              <Pon form={id} pose="stand" holding={null} />
              <span>{met.includes(id) ? FORMS[id].name : <Label form={id} />}</span>
            </button>
          </li>
        ))}
      </ul>
      <InkButton tone="main" onPress={() => dialog.current?.close()}>
        とじる
      </InkButton>
    </dialog>
  )
}
