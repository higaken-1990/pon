// JPEG 1枚を、A4・1ページの PDF に包む
export function wrapJpegAsPdf(jpeg: Uint8Array<ArrayBuffer>, width: number, height: number) {
  const parts: Uint8Array<ArrayBuffer>[] = []
  const offsets: number[] = []
  let length = 0
  const add = (part: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof part === 'string' ? new TextEncoder().encode(part) : part
    parts.push(bytes)
    length += bytes.length
  }
  /** 次の番号の obj を始める。場所は xref に書く */
  const object = (body: string) => {
    offsets.push(length)
    add(`${offsets.length} 0 obj\n${body}`)
  }
  const draw = 'q 595.28 0 0 841.89 0 0 cm /I Do Q'

  add('%PDF-1.4\n')
  object('<</Type/Catalog/Pages 2 0 R>>\nendobj\n')
  object('<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n')
  object(
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>\nendobj\n',
  )
  object(`<</Length ${draw.length}>>stream\n${draw}\nendstream\nendobj\n`)
  object(
    `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/DeviceRGB` +
      `/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>stream\n`,
  )
  add(jpeg)
  add('\nendstream\nendobj\n')

  const xref = length
  const rows = offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')
  add(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${rows}`)
  add(`trailer<</Size ${offsets.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`)
  return new Blob(parts, { type: 'application/pdf' })
}
