import type { Phone, Scene } from '../types'
import { FRAME_MS } from './busy/motion'
import { PER_COLUMN, PER_ROW } from './busy/pixels'
import { Canvas, COLUMNS, GRAY, HEIGHT, LINE, PALE, WIDTH } from './draw'
import { APP_COLUMNS, APP_ROWS, tilesOf } from './tiles'
import { WORLDS } from './worlds'
import { ASLEEP, ease, FLIES, headOf, perform } from './worlds/play'
import type { Helper } from './worlds/play'
import { SURPRISES } from './worlds/surprises'

// The picture as a phone gets it. Nothing of ours runs there, so it is one drawing with a few seconds of him in it, which plays by itself, over and over.

/** How many of the stage's frames go by for one of these, about eight a second. */
const SKIPS = 4
/** Seconds in a loop, and how many the desk needs before it, to get to what he does there. */
const LASTS = 6, SETTLES = 3
/** How many seconds it takes until the goal is there. */
const LANDS = 1.2
/** How big a dot is, in the phone's points. On most phones that comes out as whole pixels. */
const SCALE = 8 / 3
/** The app's characters in dots, and what it keeps free at the left for words. */
const [ACROSS, DOWN] = [PER_COLUMN / 2, PER_ROW / 2]
const HIGH = Math.round(APP_ROWS * DOWN), MARGIN = Math.round(APP_COLUMNS * ACROSS) - WIDTH
/** Loops that were made already. He often goes back and forth between two acts. */
const KEPT = 8
const made = new Map<string, string>()

/** Who is there to help. The ones whose work is over are only shown in the tour, as they would come back with every loop. */
const crewOf = ({ desk, helpers, label }: Scene, t: number): Helper[] => {
  const ids = desk?.helpers ?? Array.from({ length: helpers }, (_, i) => i + 1)
  if (ids.length === 0 && label !== undefined && desk?.cut !== undefined) return [1, 2].map((id, place) => ({ id, place, age: 9, how: desk.cut?.some(one => one.id === id) === true ? 'failed' : 'done', t }))

  return ids.slice(0, 3).map((id, place) => ({ id, place, age: FLIES + 1 + t, t: 0 }))
}

/** One frame: its flat boxes by color, and its letters, each as a piece of the drawing. */
const piecesOf = (canvas: Canvas): string[] => {
  const { tiles, words } = tilesOf(canvas)
  const dots = (value: number, by: number): number => Math.round(value * by)

  return [
    ...tiles.map(([x, y, w, h, color]) => `${color}M${dots(x, ACROSS) - MARGIN} ${dots(y, DOWN)}h${dots(w, ACROSS)}v${dots(h, DOWN)}h-${dots(w, ACROSS)}z`),
    ...words.map(({ left, top, text, color }) => `<text x="${dots(left, ACROSS) - MARGIN}" y="${dots(top, DOWN) + 4}" fill="${color}">${text.replace(/[&<>]/g, '')}</text>`),
  ]
}
/** Boxes of one color go in one path. */
const join = (pieces: readonly string[]): string => {
  const paths = new Map<string, string>()
  for (const piece of pieces) if (piece.startsWith('#')) paths.set(piece.slice(0, 7), (paths.get(piece.slice(0, 7)) ?? '') + piece.slice(7))

  return [...paths].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('') + pieces.filter(piece => piece.startsWith('<')).join('')
}

/** Moves all of the picture to the right by whole characters. */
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
/** A stage hook that reaches in from the right, with its bend at `x` and its pole at `y`. */
const crook = (canvas: Canvas, x: number, y: number): void => {
  canvas.dx = canvas.dy = 0
  canvas.floor = HEIGHT
  canvas.rect(x + 1, y + 1, WIDTH, 1, GRAY)
  canvas.rect(x + 1, y, WIDTH, 1, PALE)
  canvas.rect(x, y - 5, 2, 6, PALE)
  canvas.rect(x + 1, y - 6, 4, 2, PALE)
  canvas.rect(x + 4, y - 5, 2, 2, PALE)
}
/** When the hook is on its way to him, has him, and pulls, in seconds, and when he is gone. */
const REACHES = 2.6, HAS = 3.3, PULLS = 3.9, GONE = 4.5
/** When he is back in his place, and the hook out of the picture. */
const BACK = 0.6, FREE = 1.4
export const OUT_MS = 4800, IN_MS = 1500
/** How far to the right everything is, and how far the hook is from him. */
const pulled = (t: number): number => (t < PULLS ? -2 * ease(t, HAS + 0.2, PULLS) : WIDTH * Math.min(1, (t - PULLS) / (GONE - PULLS)) ** 2)
const shoved = (t: number): number => WIDTH * Math.max(0, 1 - t / BACK) ** 2 - (t > BACK && t < BACK + 0.15 ? 2 : 0)

const framesOf = (scene: Scene, way: Phone['way']): { frames: string[][]; step: number } => {
  const { [scene.world]: world } = WORLDS
  // At the desk, whoever is worn out sleeps
  const its: Scene = way === 'out' ? { ...scene, act: 'idle', helpers: 0, desk: undefined, isTired: 'step' in world } : scene
  const act = its.desk?.act === 'stuck' ? 'stuck' : its.act
  const lasts = way !== undefined ? (way === 'out' ? OUT_MS : IN_MS) / 1000 : lastsOf(its)
  // A tug has to be quick
  const skips = way === undefined ? SKIPS : SKIPS / 2
  const step = (skips * FRAME_MS) / 1000
  if ('step' in world) {
    world.leave()
    for (let t = 0; t < SETTLES; t += FRAME_MS / 1000) world.step(its, false)
  }
  const frames = Array.from({ length: Math.floor(lasts / step) }, (_, i) => {
    const t = i * step
    if ('step' in world) for (let k = 0; k < skips; k++) world.step(its, false)
    const canvas = new Canvas()
    const land = act === 'done' && world.goal !== undefined ? Math.min(1, t / LANDS) : 0
    // The hook wakes him
    const age = way === 'out' && t < HAS ? ASLEEP + 1 + t : t
    perform(canvas, world, { ...its, act, was: act, age, s: t, since: 99, down: 0, crew: way === undefined ? crewOf(its, t) : [], lift: 0, sunk: 0, land, ...(its.show === 'surprise' && { surprise: t }) })
    if (way !== undefined) {
      const [x, y] = headOf(canvas)
      const by = way === 'out' ? pulled(t) : shoved(t)
      if (way === 'out' && t >= HAS && t < PULLS) canvas.letter(x + 4 - canvas.dx, y - 11 - canvas.dy, '!', LINE)
      slide(canvas, by)
      const away = WIDTH * (way === 'out' ? 1 - ease(t, REACHES, HAS) : ease(t, BACK + 0.15, FREE))
      crook(canvas, x - 3 + 2 * Math.round((by + away) / 2), y + 6)
    }
    return piecesOf(canvas)
  })
  if ('step' in world) world.leave()

  return { frames, step }
}

/** How long a loop of it is, in seconds. */
export const lastsOf = ({ world: name, show }: Scene): number => {
  const { [name]: world } = WORLDS
  if (show === 'surprise') return SURPRISES[name].lasts
  if (!('bored' in world)) return LASTS

  return typeof show === 'number' ? (world.bored[show]?.lasts ?? LASTS) : show === 'arrives' ? world.arrives.lasts : LASTS
}

/**
 * The drawing. What never moves is in it once, and of the rest one frame shows after the other.
 * On his `way` in or out it plays only once, and then he stays where he got to.
 */
export const loopOf = ({ scene, way }: Pick<Phone, 'scene' | 'way'>): string => {
  const { place: _, visitAt: __, trip: ___, label, ...its } = scene
  const key = JSON.stringify([its, way, label !== undefined])
  const known = made.get(key)
  if (known !== undefined) return known

  const { frames, step } = framesOf(scene, way)
  const often = new Map<string, number>()
  for (const piece of frames.flat()) often.set(piece, (often.get(piece) ?? 0) + 1)
  // Once he is gone, so is everything
  const isStill = (piece: string): boolean => way !== 'out' && often.get(piece) === frames.length
  const lasts = frames.length * step
  const last = frames.length - 1
  const moving = frames.map((pieces, i) => {
    const delay = `animation-delay:${(i * step - (way === undefined ? lasts : 0)).toFixed(3)}s`
    return `<g style="${delay}${way === 'in' && i === last ? ';animation-name:k;animation-fill-mode:forwards' : ''}">${join(pieces.filter(piece => !isStill(piece)))}</g>`
  })
  const [wide, high] = [Math.round(WIDTH * SCALE), Math.round(HIGH * SCALE)]
  // Where nothing may move, one frame is left: the first, or the one where he is back
  const only = `${way === 'in' ? 'g:last-of-type' : 'g:first-of-type'}{visibility:visible}`
  const style = `g{visibility:hidden;animation:f ${lasts.toFixed(3)}s steps(1) ${way === undefined ? 'infinite' : '1'}}${way === undefined ? only : ''}@keyframes f{0%{visibility:visible}${(100 / frames.length).toFixed(4)}%,100%{visibility:hidden}}@keyframes k{0%,100%{visibility:visible}}@media(prefers-reduced-motion:reduce){g{animation:none!important}${only}}text{font:5px monospace}`
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${high}" viewBox="0 0 ${WIDTH} ${HIGH}" shape-rendering="crispEdges"><style>${style}</style>${join((frames[0] ?? []).filter(isStill))}${moving.join('')}</svg>`
  if (made.size >= KEPT) made.delete([...made.keys()][0] ?? '')
  made.set(key, source)

  return source
}
