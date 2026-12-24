import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { hideFrom, put, rand, ramp, rgb, type RGB } from '../util'

const ROWS = HI ? 88 : 56
const COLS = HI ? 128 : 84
const HIGH = 22.5
const LINE = HIGH / ROWS
const CHAR = 13.4 / COLS

const you = rgb('#ff8a45', 1.1)
const claude = rgb('#e6f0ff', 0.85)
const outputs = [ramp(rgb('#0b5a78'), rgb('#19a7b8')), ramp(rgb('#143f96'), rgb('#3f7ff0')), ramp(rgb('#0c6a5c'), rgb('#27c79a')), ramp(rgb('#3a2f9c'), rgb('#7a6cf5'))]

interface Row {
  tool: boolean
  words: [from: number, length: number][]
  colour: (word: number) => RGB
}

const write = (from: number, to: number, seed: number) => {
  const words: [number, number][] = []
  for (let c = from, n = 0; c < to; n++) {
    const length = Math.min(to - c, 2 + Math.floor(rand(seed, n) * 9))
    words.push([c, length])
    c += length + 1
  }
  return words
}

// A session as a transcript: short messages from both sides, long tool output between them.
const rows: Row[] = []
for (let i = 0; rows.length < ROWS; i++) {
  rows.push({ tool: false, words: write(Math.floor(COLS * 0.42), Math.floor(COLS * (0.75 + rand(i, 1) * 0.25)), i + 100), colour: () => you })
  const lines = 1 + Math.floor(rand(i, 8) * 2)
  for (let k = 0; k < lines; k++) rows.push({ tool: false, words: write(0, Math.floor(COLS * (0.5 + rand(i * 3 + k, 2) * 0.32)), i * 3 + k + 300), colour: () => claude })
  const count = 6 + Math.floor(rand(i, 3) * 8)
  const shade = outputs[i % outputs.length]
  for (let k = 0; k < count; k++) {
    const seed = i * 20 + k + 700
    const indent = Math.floor(rand(seed, 40) * 4) * 4
    rows.push({ tool: true, words: write(indent, Math.floor(COLS * (0.45 + rand(seed, 41) * 0.55)), seed), colour: (w) => shade(rand(seed * 3 + w, 42)) })
  }
}
rows.length = ROWS
const kept = rows.filter((r) => !r.tool).length

export class Trim implements Form {
  private trimmed = false

  view(): Framing {
    if (this.trimmed) return { target: [0, kept * LINE * 0.75, 0], azimuth: -28, elevation: 12, width: 17, height: 11 }
    return { target: [0, HIGH / 2, 0], azimuth: -30, elevation: 6, width: 19, height: 28 }
  }

  enter(ctx: Context) {
    this.trimmed = false
    ctx.emit('trimmed', 0)
  }

  send(key: string, value: number, ctx: Context) {
    if (key !== 'trim' || this.trimmed === !!value) return
    this.trimmed = !!value
    ctx.emit('trimmed', value)
    ctx.morph(1.6, 0.04)
  }

  update(out: Target) {
    let i = 0
    let seen = 0
    const pitch = this.trimmed ? LINE * 1.5 : LINE
    rows.forEach((row, r) => {
      const y = this.trimmed ? (kept - seen - 0.5) * pitch : (ROWS - r - 0.5) * pitch
      if (!row.tool) seen++
      row.words.forEach(([from, length], w) => {
        const colour = row.colour(w)
        for (let c = 0; c < length; c++) {
          const x = (from + c + 0.5 - COLS / 2) * CHAR
          const layers = row.tool ? 1 : 3
          for (let d = 0; d < layers; d++, i++) {
            if (row.tool && this.trimmed) put(out, i, x + (rand(i, 5) - 0.5) * 16, 0, 4 + rand(i, 6) * 10, 0, 0, 0, colour)
            else put(out, i, x, y, row.tool ? 0 : (d - 0.5) * 0.24, CHAR, pitch * 0.62, row.tool ? 0.3 + rand(r, 43) * 0.35 : 0.24, colour)
          }
        }
      })
    })
    hideFrom(out, i, N)
    return false
  }
}
