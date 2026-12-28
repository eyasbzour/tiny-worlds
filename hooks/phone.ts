import type { Phone, Scene } from '../types'
import { FRAME_MS } from './busy/motion'
import { PER_COLUMN, PER_ROW } from './busy/pixels'
import { Canvas, WIDTH } from './draw'
import { HAS, shove, yank } from './hook'
import { APP_COLUMNS, APP_ROWS, tilesOf } from './tiles'
import { WORLDS } from './worlds'
import { ASLEEP, FLIES, perform } from './worlds/play'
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

/** Seconds he sleeps before the hook comes for him. */
export const DOZES = 2.6
export const OUT_MS = 4800, IN_MS = 1500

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
    const age = way === 'out' && t < DOZES + HAS ? ASLEEP + 1 + t : t
    perform(canvas, world, { ...its, act, was: act, age, s: t, since: 99, down: 0, crew: way === undefined ? crewOf(its, t) : [], lift: 0, sunk: 0, land, ...(its.show === 'surprise' && { surprise: t }) })
    if (way === 'out') yank(canvas, t - DOZES)
    if (way === 'in') shove(canvas, t)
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
export const loopOf = ({ scene, way: given }: Pick<Phone, 'scene' | 'way'>): string => {
  const way = scene.show === 'yank' ? 'out' : given
  const { place: _, visitAt: __, trip: ___, calls: ____, label, ...its } = scene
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
