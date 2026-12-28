import { BROWN, CLAY, DARK, GOLD, GRAY, GREEN, INK, LINE, MINT, NAVY, PAPER, PURPLE, RED, SAND, SOOT, STONE } from './draw'
import type { Canvas } from './draw'

// Clawd as busy-clawd draws him (samyin999, MIT license, see LICENSE-busy-clawd.txt), as large as there: the same body,
// wide-set eyes and four short legs. There he gets a second pair of hands while he works. Here he has two arms, and they do everything.

/** A hat, drawn upward from the top of his head, with the middle of it over the middle of that. Its last two rows share characters with his head, so they have one color. */
export type Hat = readonly string[]
const INKS: Readonly<Record<string, string>> = { r: RED, w: PAPER, b: NAVY, y: GOLD, g: GRAY, p: PURPLE, d: DARK, B: BROWN }
export const PARTY: Hat = ['.....pp.....', '.....pp.....', '....pppp....', '....pppp....']
/** A miner's, with its lamp in front. */
export const HELMET: Hat = ['...yyyyyy...', '.yyyyyyyyyy.', '.yyywwwwyyy.', '.yyywwwwyyy.', 'yyyyyyyyyyyy', 'yyyyyyyyyyyy']
export const BERET: Hat = ['.....rr.....', '..rrrrrrrr..', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr']
export const STRAW: Hat = ['....yyyyyyyy....', '....yyyyyyyy....', 'yyyyyyyyyyyyyyyy', 'yyyyyyyyyyyyyyyy']
/** The top of the astronaut's helmet, with a red light. */
export const DOME: Hat = ['.....rr.....', '.....rr.....', '..wwwwwwww..', '.wwwwwwwwww.']
export const FEDORA: Hat = ['....BBBBBBBB....', '....dddddddd....', 'BBBBBBBBBBBBBBBB', 'BBBBBBBBBBBBBBBB']
export const POINTED: Hat = ['........pp......', '......pppp......', '......pppp......', '.....pppppp.....', '....pppyyppp....', '....pppppppp....', 'pppppppppppppppp', 'pppppppppppppppp']
export const TOQUE: Hat = ['..wwwwwwww..', 'wwwwwwwwwwww', 'wwwwwwwwwwww', 'wwwwwwwwwwww', '..wwwwwwww..', '..wwwwwwww..', '..wwwwwwww..', '..wwwwwwww..']
export const CAP: Hat = ['..bbbbbbbb......', '..bbbbbbbb......', '..bbbbbbbbbb....', '..bbbbbbbbbb....']
export const TOP_HAT: Hat = ['..gggggggg..', '..gggggggg..', '..gggggggg..', '..gggggggg..', '..rrrrrrrr..', '..rrrrrrrr..', 'gggggggggggg', 'gggggggggggg']
const SANTA: Hat = ['....rrrrrrww', '..rrrrrrrrww', 'wwwwwwwwwwww', 'wwwwwwwwwwww']
const HATS: readonly Hat[] = [
  [],
  ['..wwwwwwww..', '..wwwwwwww..', 'bbbbbbbbbbbb', 'bbbbbbbbbbbb'], // captain
  ['rrrrrrrrrrrr', 'rrrrrrrrrrrr'], // bandana
  STRAW,
  ['ww............ww', 'ww............ww', 'wwggggggggggggww', '..gggggggggggg..'], // viking
]
/** A different one for each message, and in December every third is Santa's. */
export const hatFor = (seed: number, isDecember: boolean): Hat => (isDecember && seed % 3 === 2 ? SANTA : (HATS[seed % HATS.length] ?? []))

/**
 * How he holds himself, all in dots, so that one pose can be blended into the next. `up` lifts him off his feet, `squash`
 * presses him flatter, and from 3 on he sits, `left` and `right` raise his arms, and `x` turns his eyes.
 */
export type Pose = { lean: number; up: number; squash: number; left: number; right: number; x: number }
export const REST: Pose = { lean: 0, up: 0, squash: 0, left: 0, right: 0, x: 0 }
export const blend = (from: Pose, to: Pose, p: number): Pose =>
  Object.fromEntries(Object.entries(to).map(([key, value]) => [key, from[key as keyof Pose] + (value - from[key as keyof Pose]) * p])) as Pose

export type Eyes = 'open' | 'shut' | 'happy' | 'wink'
export type Spot = readonly [x: number, y: number]
/** Where his right hand is, and his right eye: the top left dot of each. `top` is that of his hat. */
export type Him = { hand: Spot; eye: Spot; top: number }

/** How wide and high he is, and how far down his arms are. */
const WIDE = 12, HIGH = 10, ARMS = 5

/** Puts a hat on a head, or where one would be, whose left side is at `x` and whose top is at `y`. */
export const putHat = (c: Canvas, hat: Hat, x: number, y: number): void => c.sprite(x + (WIDE - (hat[0]?.length ?? 0)) / 2, y - hat.length, hat, INKS)

/** What he looks like, if not as he always does. `face` draws on him, with the top left dot of his head, before his eyes are put in, and those are `near` dots closer to each other. */
export type Skin = { color?: string; ink?: string; near?: number; face?: (c: Canvas, x: number, y: number) => void }
/** All that is left to see when he is burnt is the whites of his eyes. */
export const BURNT: Skin = { color: SOOT, ink: PAPER }
/** In a white suit, with his face behind the glass. */
export const SUIT: Skin = {
  color: PAPER,
  near: 1,
  face: (c, x, y) => c.rect(x + 1, y + 1, 10, 4, CLAY),
}
/** It starts between his eyes, not in the characters that these are in, gets wider below them, and ends in a point. */
export const beard = (c: Canvas, x: number, y: number, long: number): void => {
  c.rect(x + 4, y + 4, 4, long, PAPER)
  c.rect(x + 2, y + 6, 8, long - 3, PAPER)
}

/** `x` is his left side and `y` the floor his feet are on. */
export const clawd = (c: Canvas, x: number, y: number, hat: Hat, pose: Pose, eyes: Eyes, { color: skin = CLAY, ink = INK, near = 0, face }: Skin = {}): Him => {
  const squash = pose.squash < 0.5 ? 0 : 2
  // Sideways he only moves by whole characters, and up and down by half ones, all of him at once. Anywhere in between his outline would smear, his eyes would shift in his face and his legs would come and go
  const [left, feet] = [x + 2 * Math.round(pose.lean / 2), 2 * Math.round((y - pose.up + c.dy) / 2) - Math.round(c.dy)]
  const top = feet - HIGH + squash
  const legs = pose.squash < 2.5 ? 2 : 0
  // Pressed down there is less of him to have arms on
  const [low, high] = [pose.left, pose.right].map(raised => Math.min(feet - legs - 2, Math.round(top + ARMS - raised))) as [number, number]

  for (const leg of [1, 3, 8, 10]) c.rect(left + leg, feet - legs, 1, legs, skin)
  c.rect(left, top, WIDE, feet - legs - top, skin)
  c.rect(left - 2, low, 2, 2, skin)
  c.rect(left + WIDE, high, 2, 2, skin)

  face?.(c, left, top)

  const [ex, ey] = [Math.round(pose.x), top + 2]
  const at = [left + 2 + near + ex, left + 9 - near + ex] as const
  at.forEach((eye, i) => {
    if (eyes === 'happy') c.flatEye(eye - i, ey, eye, '^', ink)
    else if (eyes === 'shut' || (eyes === 'wink' && i === 0)) c.flatEye(eye - 1 + i, ey + 1, eye, '\u2500', ink)
    else c.rect(eye, ey, 1, 2, ink)
  })
  putHat(c, hat, left, top)

  return { hand: [left + WIDE, high], eye: [at[1], ey], top: top - hat.length }
}

// ---- The little ones ----

const COATS = [RED, GOLD, NAVY] as const
const coatOf = (i: number): string => COATS[i % COATS.length] ?? RED
/** How much room a little one takes. */
export const RING = 10
/** How its work ended, once it has, and for how many seconds it has known. */
export type Mood = { how?: 'done' | 'failed'; t: number }
/** How high it is in its hop of joy. */
export const hopOf = ({ how, t }: Mood): number => (how === 'done' ? Math.round(3 * Math.abs(Math.sin(t * 5)) * Math.max(0, 1 - t)) : 0)
/**
 * One of the little ones, for a subagent. `x` is the left side of its place and `y` what it is on, `i` says which it is, and
 * `s` how long the world has been going.
 */
export type Little = (c: Canvas, x: number, y: number, i: number, s: number, mood: Mood) => void
const head = (c: Canvas, x: number, floor: number, i: number, s: number, mood: Mood): void => {
  const y = floor - hopOf(mood)
  c.rect(x + 2, y - 9, 6, 6 + floor - y, CLAY)
  if (mood.how === 'failed') for (const eye of [2, 6]) c.flatEye(x + eye, y - 7, x + eye, '\u2500', INK)
  else if (mood.how === 'done') for (const eye of [3, 6]) c.rect(x + eye, y - 8, 1, 1, INK)
  else if ((s + i) % 3.1 > 0.14) for (const eye of [3, 6]) c.rect(x + eye, y - 8, 1, 2, INK)
}
/** In a swimming ring, which loses its air if things go wrong. */
export const swimmer: Little = (c, x, ground, i, s, mood) => {
  // All of the ring is above the line
  const y = ground - 2
  const color = coatOf(i)
  const flat = mood.how === 'failed' ? Math.min(2, Math.floor(mood.t * 3)) : 0
  head(c, x, y + flat, i, s, mood)
  // It comes up a little around him, and has two light patches
  if (flat === 0) {
    c.rect(x + 1, y - 4, 8, 1, color)
    c.rect(x + 2, y - 4, 6, 1, CLAY)
  }
  c.rect(x, y - 3 + flat, RING, 2 - Math.min(1, flat), color)
  c.rect(x + 1, y - 1, RING - 2, 1, color)
  for (const patch of [2, 6]) c.rect(x + patch, y - 3 + flat, 2, 3 - flat, PAPER)
}
/** One that looks out from behind something, which is drawn by `base` in a color of its own. `hat` is the color of what it wears, if that isn't the same. */
const behind = (base: (c: Canvas, x: number, y: number, color: string, mood: Mood) => void, hat?: (color: string, mood: Mood) => string, wide = 6): Little => (c, x, y, i, s, mood) => {
  const color = coatOf(i)
  head(c, x, y - 1, i, s, mood)
  c.rect(x + 2, y - 12 - hopOf(mood), wide, 2, hat?.(color, mood) ?? color)
  base(c, x, y, color, mood)
}
/** With a helmet, in a hole in the ground. */
export const digger = behind((c, x, y) => c.rect(x, y - 4, RING, 4, STONE), (color, { how }) => (how === 'failed' ? GRAY : color))
/** With a beret, behind a pot of paint. */
export const sketcher = behind((c, x, y, color, { how }) => {
  c.rect(x, y - 6, RING, 2, how === 'failed' ? GRAY : color)
  c.rect(x, y - 4, RING, 4, GRAY)
}, undefined, 8)
/** Behind a cabbage, which wilts if things go wrong. */
export const gardener = behind((c, x, y, _, { how }) => {
  c.rect(x, y - 4, RING, 4, how === 'failed' ? BROWN : GREEN)
  if (how !== 'failed') c.rect(x + 4, y - 4, 2, 2, MINT)
})
/** Behind a pile of files, most of which end up on the floor if things go wrong. */
export const sleuth = behind((c, x, y, color, { how }) => {
  if (how !== 'failed') c.rect(x, y - 6, RING, 2, SAND)
  c.rect(x, y - 4, RING, 2, color)
  c.rect(x, y - 2, RING, 2, SAND)
}, () => BROWN)
/** Behind a pan. If things go wrong, all in it is burnt, and smokes. */
export const cook = behind((c, x, y, color, { how, t }) => {
  c.rect(x, y - 6, RING, 2, how === 'failed' ? DARK : color)
  c.rect(x, y - 4, RING, 4, GRAY)
  if (how === 'failed') for (const [dx, late] of [[1, 0], [7, 0.4]] as const) c.rect(x + dx, y - 9 - Math.round(((t + late) % 0.8) * 8), 2, 2, GRAY)
}, () => PAPER, 6)
/** Behind a drum, which has a hole in it if things go wrong. */
export const drummer = behind((c, x, y, color, { how }) => {
  c.rect(x, y - 6, RING, 2, PAPER)
  if (how === 'failed') c.rect(x + 2, y - 6, 6, 2, DARK)
  c.rect(x, y - 4, RING, 4, color)
  for (const at of [0, 4, 8]) c.rect(x + at, y - 4, 2, 1, PAPER)
}, () => GRAY)
export const FROG = ['GG..GG', 'GkGGkG', 'GGGGGG', 'GGGGGG'] as const
/** With a kettle and a pointed hat. If things go wrong, it is a frog. */
export const apprentice: Little = (c, x, y, i, s, mood) => {
  const color = coatOf(i)
  if (mood.how === 'failed' && mood.t > 0.2) c.sprite(x + 2, y - 10 - Math.round(2 * Math.abs(Math.sin(mood.t * 6))), FROG, { G: GREEN, k: INK })
  else {
    head(c, x, y - 1, i, s, mood)
    c.rect(x + 2, y - 12 - hopOf(mood), 6, 2, color)
    c.rect(x + 4, y - 14 - hopOf(mood), 2, 2, color)
  }
  c.rect(x, y - 6, RING, 2, color)
  c.rect(x, y - 4, RING, 4, GRAY)
}
/** On a cord. If things go wrong, that comes loose. */
export const astronaut: Little = (c, x, y, i, s, mood) => {
  const isLoose = mood.how === 'failed'
  const [left, feet] = [x - (isLoose ? 2 * Math.floor(mood.t * 2) : 0), y - 3 - Math.round(isLoose ? mood.t * 5 : 1 + Math.sin(s * 1.6 + i))]
  if (!isLoose) c.rect(left + 8, feet - 2, RING + 2 - 8, 1, LINE)
  head(c, left, feet, i, s, mood)
  c.rect(left + 2, feet - 11 - hopOf(mood), 6, 2, PAPER)
  c.rect(left + 2, feet - 3, 6, 3, coatOf(i))
}
/** Behind a suitcase, which bursts open if things go wrong. */
export const passenger = behind((c, x, y, color, { how }) => {
  c.rect(x, y - 6, RING, 6, how === 'failed' ? BROWN : color)
  if (how === 'failed') for (const [dx, up, what] of [[0, 8, PAPER], [6, 7, MINT], [8, 9, GOLD]] as const) c.rect(x + dx, y - up, 2, 2, what)
  else for (const dx of [2, 6]) c.rect(x + dx, y - 6, 2, 2, GOLD)
}, () => BROWN)
