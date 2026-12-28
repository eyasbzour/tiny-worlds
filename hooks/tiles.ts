import type { Beneath } from 'claude-code'

import { PER_COLUMN, PER_ROW } from './busy/pixels'
import { COLUMNS, HEIGHT, PALE, PAPER, ROWS, WIDTH } from './draw'
import type { Canvas, Dot } from './draw'

// The picture as the desktop app gets it: small flat boxes, placed in parts of a character, and words between them.

/** How many dots make a character of the app's, across and down. A dot is two of busy-clawd's pixels wide and high, so they come out square and he as large as there. */
const ACROSS = PER_COLUMN / 2, DOWN = PER_ROW / 2
/** Dots of room at the left for words, which are wider there than in a terminal. */
const MARGIN = 14
/** How many dots of the picture are above what he stands on. The message box's top edge is that here, as there is no line to draw on. */
const GROUND = (ROWS - 1) * 4
export const APP_COLUMNS = (WIDTH + MARGIN) / ACROSS
export const APP_ROWS = GROUND / DOWN

/** One flat box: left, top, width, height, all in characters, and its color. */
type Tile = readonly [number, number, number, number, string]
type Word = { left: number; top: number; text: string; color: string }
export type Tiles = { tiles: readonly Tile[]; words: readonly Word[] }

/** White would be gone on the app's light background, and nothing says which one it has. So there it gets a pale edge, which suits both. */
const edged = (dots: readonly Dot[]): Dot[] => {
  const isBare = (x: number, y: number): boolean => x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && dots[y * WIDTH + x] === undefined
  return dots.map((dot, at) => {
    const [x, y] = [at % WIDTH, Math.floor(at / WIDTH)]
    return dot === PAPER && (isBare(x - 1, y) || isBare(x + 1, y) || isBare(x, y - 1) || isBare(x, y + 1)) ? PALE : dot
  })
}

/** Dots of one color, put together to as few boxes as that takes without looking far. */
export const tilesOf = ({ dots: drawn, letters, floor }: Canvas): Tiles => {
  const dots = edged(drawn)
  // What floats goes into the line of a terminal by this much, and stands on the message box here
  const sunk = Math.max(0, floor - GROUND)
  const [bottom, done] = [GROUND + sunk, new Set<number>()]
  const tiles: Tile[] = []
  for (let y = sunk; y < bottom; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const color = dots[y * WIDTH + x]
      if (color === undefined || done.has(y * WIDTH + x)) continue
      const isSame = (i: number, j: number): boolean => dots[j * WIDTH + i] === color && !done.has(j * WIDTH + i)
      let [across, down] = [1, 1]
      while (x + across < WIDTH && isSame(x + across, y)) across++
      const isRow = (j: number): boolean => Array.from({ length: across }, (_, i) => x + i).every(i => isSame(i, j))
      while (y + down < bottom && isRow(y + down)) down++
      for (let j = y; j < y + down; j++) for (let i = x; i < x + across; i++) done.add(j * WIDTH + i)
      tiles.push([(x + MARGIN) / ACROSS, (y - sunk) / DOWN, across / ACROSS, down / DOWN, color])
    }
  }

  // Letters side by side make a word, which ends where it does in a terminal. Those in the message box's own line stay out.
  const words: Word[] = []
  let last = -2
  for (const [at, { text, color }] of [...letters].sort(([a], [b]) => a - b)) {
    const [row, column] = [Math.floor(at / COLUMNS), at % COLUMNS]
    if (row >= ROWS - 1) continue
    const word = at === last + 1 && column > 0 ? words.at(-1) : undefined
    const whole = (word?.text ?? '') + text
    if (word !== undefined) words.pop()
    words.push({ left: ((column + 1) * 2 + MARGIN) / ACROSS - whole.length, top: (row * 4 - 1 - sunk) / DOWN, text: whole, color })
    last = at
  }

  return { tiles, words }
}

/** What is under the picture in the app, measured as in a terminal. */
export const asInTerminal = ({ kind, x, y, columns, rows }: Beneath): Beneath => ({
  kind,
  x: (x * ACROSS - MARGIN) / 2,
  y: (y * DOWN) / 4,
  columns: (columns * ACROSS) / 2,
  rows: (rows * DOWN) / 4,
})
