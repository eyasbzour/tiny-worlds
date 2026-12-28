/** A picture made of dots, and how it becomes terminal characters. One character holds 2 by 4 dots and two colors. */
export const COLUMNS = 39
/** The message box's own line, the row for Claude Code's notices right above it, and as far up as anything may float. */
export const ROWS = 10
export const WIDTH = COLUMNS * 2
export const HEIGHT = ROWS * 4
/** The ship is at the right. This many dots to the left of it are for helpers. */
export const LEFT = 42

// The first eleven are busy-clawd's colors, so that he and everything around him go together.
export const CLAY = '#d97757'
/** The color of eyes. They are small, so a character never gives them up for anything else in it, and gives up a hat before his face. */
export const INK = '#1f1e1d'
export const PAPER = '#f4f1ea', PALE = '#c9d6ce', LINE = '#9aa8a0', GRAY = '#7f958a'
export const GOLD = '#f2bd4b', RED = '#c8323c', GREEN = '#2f8560', BLUE = '#6aabf1'
export const WOOD = '#a8713f', DARK = '#6b4530', RIM = '#d8a868', STONE = '#7d766f'
export const PURPLE = '#9a7bd6', NAVY = '#4f7cc4', MINT = '#8fd0b1', BROWN = '#8a5a36', SAND = '#e3cf9a', SOOT = '#4a4542'

export type Dot = string | undefined
export type Run = { text: string; color?: string; backgroundColor?: string }
type Inks = Readonly<Record<string, string>>

export class Canvas {
  readonly dots: Dot[] = Array.from({ length: WIDTH * HEIGHT })
  /** Everything drawn from now on is moved by this much. */
  dx = LEFT
  dy = 0
  /** Nothing shows from this row of dots down. */
  floor = HEIGHT
  /** Letters of the terminal's own, for what is too small to draw, by the character they go in. They only show where nothing is drawn. */
  readonly letters = new Map<number, { text: string; color: string }>()
  /** What stands for a flat eye where the font has nothing as thin, by the character it goes in, and the color of that eye. */
  readonly eyes = new Map<number, { text: string; color: string }>()

  dot(x: number, y: number, color: Dot): void {
    const i = Math.round(x) + Math.round(this.dx)
    const j = Math.round(y) + Math.round(this.dy)
    if (i >= 0 && i < WIDTH && j >= 0 && j < this.floor) this.dots[j * WIDTH + i] = color
  }

  rect(x: number, y: number, w: number, h: number, color: Dot): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, color)
  }

  line(x0: number, y0: number, x1: number, y1: number, color: Dot): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let i = 0; i <= steps; i++) this.dot(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, color)
  }

  disc(x: number, y: number, r: number, color: Dot): void {
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * (r + 0.8)) this.dot(x + i, y + j, color)
  }

  /** One letter in the character that the dot at `x` and `y` is in. */
  letter(x: number, y: number, text: string, color: string): void {
    const [column, row] = [Math.floor((x + this.dx) / 2), Math.floor((y + this.dy) / 4)]
    if (column >= 0 && column < COLUMNS && row >= 0 && row < ROWS) this.letters.set(row * COLUMNS + column, { text, color })
  }

  /** An eye that is only one dot high and two wide. With coarse blocks it would be gone or a slab, so there `text` takes its place, in the character that `middle` is in. */
  flatEye(x: number, y: number, middle: number, text: string, color: string): void {
    this.rect(x, y, 2, 1, color)
    const at = (i: number): number => Math.floor((y + Math.round(this.dy)) / 4) * COLUMNS + Math.floor((i + Math.round(this.dx)) / 2)
    for (const i of [x, x + 1]) this.eyes.set(at(i), { text: at(i) === at(middle) ? text : ' ', color })
  }

  /** Takes away all that is above this row of characters. */
  keep(row: number): void {
    this.dots.fill(undefined, 0, Math.max(0, row) * 4 * WIDTH)
    for (const at of this.letters.keys()) if (at < row * COLUMNS) this.letters.delete(at)
  }

  /** Rows of letters, each a color in `inks`; anything else is left alone. */
  sprite(x: number, y: number, rows: readonly string[], inks: Inks): void {
    rows.forEach((row, j) => [...row].forEach((letter, i) => inks[letter] !== undefined && this.dot(x + i, y + j, inks[letter])))
  }
}

// ---- Characters ----

/** Dot `i` of a character is bit `i`: top left, top right, and so on down. These 26 are older than the rest, which follow in order from U+1CD00. */
const OLDER = new Map<number, number>([
  [0x00, 0x20], [0x05, 0x2598], [0x0a, 0x259d], [0x0f, 0x2580], [0x50, 0x2596], [0x55, 0x258c], [0x5a, 0x259e], [0x5f, 0x259b],
  [0xa0, 0x2597], [0xa5, 0x259a], [0xaa, 0x2590], [0xaf, 0x259c], [0xf0, 0x2584], [0xf5, 0x2599], [0xfa, 0x259f], [0xff, 0x2588],
  [0x03, 0x1fb82], [0x3f, 0x1fb85], [0xc0, 0x2582], [0xfc, 0x2586], [0x01, 0x1cea8], [0x02, 0x1ceab], [0x40, 0x1cea3], [0x80, 0x1cea0],
  [0x14, 0x1fbe6], [0x28, 0x1fbe7],
])
let next = 0x1cd00
export const FINE: readonly string[] = Array.from({ length: 256 }, (_, mask) => String.fromCodePoint(OLDER.get(mask) ?? next++))
/** For fonts without those: only quarters, which most have. */
const coarse = (mask: number): number =>
  [0x05, 0x0a, 0x50, 0xa0].reduce((sum, quarter) => ((mask & quarter) !== 0 ? sum | quarter : sum), 0)

/** For the old Windows console, whose fonts have no quarters either: the half, or the whole or nothing, that is most like it. Of two as good it is the first, so that eyes stay. */
const HALVES = [0x0f, 0xf0, 0x55, 0xaa, 0xff, 0x00]
const unlike = (one: number, other: number): number => [...(one ^ other).toString(2)].filter(bit => bit === '1').length
const half = (mask: number, halves: readonly number[] = HALVES): number => halves.reduce((a, b) => (unlike(b, mask) < unlike(a, mask) ? b : a))

/** Where the terminal shows through, the whole comes before the halves, or he would have no legs. */
const OPEN_HALVES = [0xff, ...HALVES]

/** The finest blocks that the terminal's font has. */
export type Blocks = 'fine' | 'quarters' | 'halves'
const SHAPES: Readonly<Record<Blocks, (mask: number) => number>> = { fine: mask => mask, quarters: coarse, halves: half }

const rgb = (color: string): number[] => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
/** How far off a dot is in some other color. Clawd's own is a last resort for anything else, such as the wood he stands on. */
const apart = (dot: string, color: string): number => {
  const [one, other] = [rgb(dot), rgb(color)]
  return one.reduce((sum, value, i) => sum + (value - (other[i] ?? 0)) ** 2, 0) * (color === CLAY ? 2 : 1)
}

const characterOf = (all: readonly Dot[]): { mask: number; color?: string; back?: string } => {
  // Where the terminal shows through there is only one color to give, so an eye there is a hole.
  const isOpen = all.includes(undefined) && all.some(dot => dot !== undefined && dot !== INK)
  const dots = isOpen ? all.map(dot => (dot === INK ? undefined : dot)) : all
  const filled = dots.filter(dot => dot !== undefined)
  const colors = [...new Set(filled)]
  const cost = (picked: readonly string[]): number => filled.reduce((sum, dot) => sum + Math.min(...picked.map(one => apart(dot, one))) * (dot === INK ? 6 : dot === CLAY ? 3 : 1), 0)
  const best = (options: readonly (readonly string[])[]): readonly string[] => options.reduce((a, b) => (cost(b) < cost(a) ? b : a))
  if (colors.length === 0) return { mask: 0 }
  if (filled.length < dots.length) {
    const many = (color: string): number => filled.filter(dot => dot === color).length
    return { mask: dots.reduce((sum, dot, i) => (dot === undefined ? sum : sum | (1 << i)), 0), color: colors.reduce((a, b) => (many(b) > many(a) ? b : a)) }
  }
  if (colors.length === 1) return { mask: 0, back: colors[0] }
  const [back = '', color = ''] = best(colors.flatMap((one, i) => colors.slice(i + 1).map(other => [one, other])))
  return { mask: dots.reduce((sum, dot, i) => (apart(dot ?? back, color) < apart(dot ?? back, back) ? sum | (1 << i) : sum), 0), color, back }
}

const known = new Map<string, ReturnType<typeof characterOf>>()

/** The last `rows` rows of the picture. */
export const cells = ({ dots, letters, eyes }: Canvas, blocks: Blocks, rows = ROWS): Run[][] =>
  Array.from({ length: rows }, (_, i) => {
    const row = ROWS - rows + i
    const runs: Run[] = []
    for (let column = 0; column < COLUMNS; column++) {
      const its = Array.from({ length: 8 }, (_, k) => dots[(row * 4 + (k >> 1)) * WIDTH + column * 2 + (k & 1)])
      // Something may have been drawn over the eye since
      const flat = blocks === 'fine' ? undefined : eyes.get(row * COLUMNS + column)
      const eye = flat !== undefined && its.includes(flat.color) && !its.includes(undefined) ? flat : undefined
      const key = its.join()
      const one = eye !== undefined ? { mask: 0, back: its.find(dot => dot !== eye.color) } : known.get(key) ?? characterOf(its)
      if (known.size > 5000) known.clear()
      if (eye === undefined) known.set(key, one)
      const letter = one.mask === 0 && one.back === undefined ? letters.get(row * COLUMNS + column) : eye
      const text = letter?.text ?? FINE[blocks === 'halves' && one.back === undefined ? half(one.mask, OPEN_HALVES) : SHAPES[blocks](one.mask)] ?? ' '
      const [color, back] = [letter?.color ?? one.color, one.back]
      const last = runs.at(-1)
      if (last !== undefined && last.color === color && last.backgroundColor === back) last.text += text
      else runs.push({ text, ...(color !== undefined && { color }), ...(back !== undefined && { backgroundColor: back }) })
    }
    return runs
  })
