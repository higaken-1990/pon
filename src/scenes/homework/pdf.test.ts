import { describe, expect, test } from 'vitest'
import { wrapJpegAsPdf } from './pdf'

const jpeg = new Uint8Array([0xff, 0xd8, 0, 10, 13, 0x80, 0xfe, 0xff, 0xd9])

describe('JPEG を PDF に包む', async () => {
  const blob = wrapJpegAsPdf(jpeg, 2480, 3508)
  // 1バイトを1文字にして、文字の場所とバイトの場所をそろえる
  const text = Buffer.from(await blob.arrayBuffer()).toString('latin1')

  test('PDF として始まって終わる', () => {
    expect(blob.type).toBe('application/pdf')
    expect(text.startsWith('%PDF-1.4\n')).toBe(true)
    expect(text.endsWith('%%EOF')).toBe(true)
  })

  test('xref の位置が、各 obj の先頭を指す', () => {
    const start = Number(/startxref\n(\d+)\n%%EOF$/.exec(text)?.[1])
    expect(text.slice(start, start + 9)).toBe('xref\n0 6\n')
    const rows = text
      .slice(start + 9)
      .split('\n')
      .slice(0, 6)
    // xref の1行は、改行を入れて20バイトと決まっている
    for (const row of rows) expect(row).toMatch(/^\d{10} \d{5} [fn] $/)
    for (const [i, row] of rows.slice(1).entries()) {
      const offset = Number(row.slice(0, 10))
      expect(text.slice(offset, offset + 8)).toBe(`${i + 1} 0 obj\n`)
    }
    expect(text).toContain('trailer<</Size 6/Root 1 0 R>>')
  })

  test('絵の大きさと中身を、そのまま持つ', () => {
    expect(text).toContain(`/Width 2480/Height 3508/`)
    const found = /\/Length (\d+)>>stream\n(?=\xff\xd8)/.exec(text)
    expect(Number(found?.[1])).toBe(jpeg.length)
    const from = (found?.index ?? 0) + (found?.[0].length ?? 0)
    expect([...Buffer.from(text.slice(from, from + jpeg.length), 'latin1')]).toEqual([...jpeg])
    expect(text.slice(from + jpeg.length)).toMatch(/^\nendstream\nendobj\n/)
  })

  test('描く命令の長さが合っている', () => {
    const [, length, body] = /<<\/Length (\d+)>>stream\n(q[^\n]*)\nendstream/.exec(text) ?? []
    expect(Number(length)).toBe(body?.length)
  })
})
