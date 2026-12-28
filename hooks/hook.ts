import { COLUMNS, GRAY, HEIGHT, LINE, PALE, WIDTH } from './draw'
import type { Canvas } from './draw'
import { ease, headOf } from './worlds/play'

// The stage hook, which reaches in from the right. It yanks him out of the picture, with all he has there, and shoves him back in.

/** When the hook has him, when it pulls, and when he is gone, in seconds. */
export const HAS = 0.7, GONE = 1.9
const PULLS = 1.3
/** When he is back in his place, and when the hook is out of the picture. */
const BACK = 0.6
export const FREE = 1.4

/** Moves all of the picture to the right, by whole characters. */
const slide = (canvas: Canvas, by: number): void => {
  const columns = Math.round(by / 2)
  const before = canvas.dots.slice()
  for (let i = 0; i < before.length; i++) {
    const x = (i % WIDTH) - columns * 2
    canvas.dots[i] = x >= 0 && x < WIDTH ? before[i - columns * 2] : undefined
  }
  const letters = [...canvas.letters]
  canvas.letters.clear()
  for (const [at, letter] of letters) if ((at % COLUMNS) + columns >= 0 && (at % COLUMNS) + columns < COLUMNS) canvas.letters.set(at + columns, letter)
}
/** The hook itself, with its bend at `x` and its pole at `y`. */
const crook = (canvas: Canvas, x: number, y: number): void => {
  const { dx, dy } = canvas
  canvas.dx = canvas.dy = 0
  canvas.rect(x + 1, y + 1, WIDTH, 1, GRAY)
  canvas.rect(x + 1, y, WIDTH, 1, PALE)
  canvas.rect(x, y - 5, 2, 6, PALE)
  canvas.rect(x + 1, y - 6, 4, 2, PALE)
  canvas.rect(x + 4, y - 5, 2, 2, PALE)
  Object.assign(canvas, { dx, dy })
}
const drag = (canvas: Canvas, by: number, away: number, isStartled: boolean): void => {
  const [x, y] = headOf(canvas)
  if (isStartled) canvas.letter(x + 4 - canvas.dx, Math.max(0, y - 11) - canvas.dy, '!', LINE)
  slide(canvas, by)
  if (y < HEIGHT) crook(canvas, x - 3 + 2 * Math.round((by + away) / 2), y + 6)
}

/** `t` seconds after the hook set out to get him. */
export const yank = (canvas: Canvas, t: number): void => {
  if (t < 0) return
  const by = t < PULLS ? -2 * ease(t, HAS + 0.2, PULLS) : WIDTH * Math.min(1, (t - PULLS) / (GONE - PULLS)) ** 2
  drag(canvas, by, WIDTH * (1 - ease(t, 0, HAS)), t >= HAS && t < PULLS)
}
/** `t` seconds after it began to bring him back. He goes a little too far. */
export const shove = (canvas: Canvas, t: number): void => {
  if (t >= FREE) return
  const by = WIDTH * Math.max(0, 1 - t / BACK) ** 2 - (t > BACK && t < BACK + 0.15 ? 2 : 0)
  drag(canvas, by, WIDTH * ease(t, BACK + 0.15, FREE), false)
}
