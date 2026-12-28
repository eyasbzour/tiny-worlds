import { gardener, STRAW } from '../clawd'
import { BLUE, BROWN, DARK, GOLD, GRAY, GREEN, LINE, MINT, PALE, RED, RIM, STONE, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, ease, HIM, INKS, juggles, jumps, lines, pileAt, puffs, track, visit, writing, zzz } from './play'
import type { Play, World } from './play'

const CARROT = '#e08a3c'
const MORE = { ...INKS, o: CARROT }

// ---- What he does ----

const soil = (c: Canvas, x = 24, wide = 12): void => c.rect(x, DECK - 2, wide, 2, DARK)
/** A sprout that has grown so high, from 0 to 6. */
const sprout = (c: Canvas, x: number, high: number): void => {
  c.rect(x, DECK - 2 - high, 2, high, GREEN)
  if (high > 2) c.rect(x + 2, DECK - 2 - high, 2, 2, MINT)
  if (high > 4) c.rect(x - 2, DECK - high, 2, 2, MINT)
}
/** He waits for something to come up. */
const GROWS = 5
const think: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 1.5) % 4 === 0 ? 1 : 0 }),
  draw: (c, { t }) => {
    soil(c)
    sprout(c, 30, Math.round(track(t % GROWS, [0.6, 0], [3.6, 6])))
  },
}

const CORN = ['..yy..', '..yy..', 'G.yy.G', 'GGyyGG', '.GGGG.', '..GG..', '..GG..', '..GG..', '..GG..', '..GG..']
/** A close look at the corn: through the glass a beetle turns out to be sitting there. */
const readAct: Play = {
  pose: t => ({ x: 1, right: track(t % 4, [0, 0], [1.4, 3], [2.6, 3], [4, 0]) }),
  draw: (c, { him: { hand: [x, y] } }) => {
    c.sprite(30, 2, CORN, MORE)
    c.rect(x + 2, y, 4, 2, WOOD)
    c.disc(x + 8, y, 3, LINE)
    c.disc(x + 8, y, 2, PALE)
    if (y < 6) c.rect(x + 8, y, 2, 2, RED)
  },
}

/** Seconds for one stroke of the hoe, when in it the hoe lands, and how many there are to a row. */
const STROKE = 0.9, LANDS = 0.5, ROW = 4
const UP = ['..LLLL', '..ww..', '..ww..', '..ww..', '..ww..', '..ww..', '..ww..', '..ww..'], DOWN = ['......LL', 'wwwwwwLL', 'wwwwwwLL', '......LL']
const edit: Play = {
  pose: t => ({ x: 1, right: track(t % STROKE, [0, 1], [0.3, 3], [0.4, 3], [LANDS, -1], [0.7, -1], [0.85, 1]) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % STROKE
    const n = Math.floor(t / STROKE) % ROW + (p > LANDS ? 1 : 0)
    soil(c)
    // One plant for every stroke
    for (let i = 0; i < Math.min(3, n); i++) sprout(c, 26 + i * 4, i === n - 1 && p > LANDS ? 2 : 4)
    if (p > LANDS && p < 0.72) c.sprite(x + 2, y - 1, DOWN, MORE)
    else c.sprite(x, y - 7, UP, MORE)
  },
}

/** An old tractor, which only starts after a pull or two. Seconds from one start to the next, and when it goes. */
const START = 5, GOES = 1.8
const TRACTOR = ['....gggggg....', '....gggggg....', '....ll..ll..gg', '....ll..ll..gg', 'rrrrrrrrrrrrrr', 'rrrrrrrrrrrrrr', 'ggggggrrrrrrrr', 'ggllggrrrrgggg', 'ggllgg....gllg', 'gggggg....gggg']
const command: Play = {
  pose: t => ({ x: 1, right: track(t % START, [0.3, 0], [0.5, 3], [0.8, 0], [1.4, 0], [1.6, 3], [GOES, 0]), lean: [0.5, 1.6].some(at => t % START > at && t % START < at + 0.25) ? -2 : 0 }),
  eyes: t => (t % START > GOES + 0.2 && t % START < GOES + 2 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const p = t % START
    const isOn = p > GOES
    c.sprite(22, 2 - (isOn && Math.floor(t * 12) % 2 === 0 ? 1 : 0), TRACTOR, MORE)
    if (!isOn && p > 0.8 && p < 1.3) c.rect(34, 0, 2, 2, GRAY)
    if (isOn) puffs(c, t, [34, 1], 11)
  },
}

/** Out of the well comes whatever is down there. Seconds for one bucket. */
const BUCKET = 5
const FOUND: readonly (readonly string[])[] = [['GG.GG', 'GkGkG', 'GGGGG'], ['..y..', 'yyyyy', '.y.y.'], ['.www.', 'wwwww', 'ww.ww']]
const web: Play = {
  pose: t => {
    const p = t % BUCKET
    return { x: 1, right: p < 1.2 ? 0 : p < 3 ? 1 + 2 * Math.abs(Math.sin(p * 5)) : 1 }
  },
  eyes: t => (t % BUCKET > 3.1 && t % BUCKET < 4.5 ? 'happy' : 'open'),
  draw: (c, { t, seed }) => {
    const p = t % BUCKET
    const y = Math.round(track(p, [0, 4], [1, 12], [1.4, 12], [3, 4]))
    for (const x of [24, 34]) c.rect(x, 0, 2, 8, WOOD)
    c.rect(29, 0, 2, y, LINE)
    c.rect(28, y, 4, 3, GRAY)
    if (p > 1.4) c.sprite(28, y - 3, FOUND[(Math.floor(t / BUCKET) + seed) % FOUND.length] ?? [], MORE)
    c.rect(22, -2, 14, 2, RED)
    c.rect(26, -4, 6, 2, RED)
    c.rect(24, 8, 12, 4, STONE)
    c.rect(24, 8, 12, 1, LINE)
  },
}

/** He paints a sign. */
const reply: Play = {
  pose: writing,
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(28, 8, 4, 4, WOOD)
    c.rect(24, 0, 12, 8, RIM)
    lines(c, t, [26, 1], [8, 5, 7], DARK)
    c.rect(x + 2, y, 2, 1, WOOD)
    c.rect(x + 3, y - 1, 1, 2, DARK)
  },
}

/** Hay, which has to become a bale. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    c.rect(HIM - 2, DECK - high, 16, high, GOLD)
    for (const x of [HIM + 1, HIM + 10]) c.rect(x, DECK - high, 1, high, WOOD)
  },
}

/** A hen that walks up and down, and pecks. */
const HEN = ['....rr..', '....ppyy', 'pp..pp..', 'pppppp..', 'pppppp..', '..y.y...'], PECKS = ['........', '........', 'pp......', 'ppppppr.', 'pppppppp', '..y.y.y.']
const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: Math.sin(s * 0.5) > -0.2 ? 1 : 0 }),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s }) => {
    const p = s % 8
    c.sprite(2 * Math.round(track(p, [0, 24], [2, 28], [5, 28], [7, 24]) / 2), 6, (p > 2.4 && p < 4.6 && Math.floor(p * 4) % 2 === 0) ? PECKS : HEN, MORE)
    if (t > ASLEEP) zzz(c, s)
  },
}

/** No rain, and not a drop left in his can. */
const CAN = ['.gggg...', 'ggggggll', 'gggggg..', 'gggggg..']
const stuck: Play = {
  pose: t => ({ x: 1, right: 2 + (t % 2 < 0.8 ? Math.floor(t * 10) % 2 : 0) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(28, -8, 6, 6, GOLD)
    if (Math.floor(t * 2) % 2 === 0) for (const [dx, dy] of [[26, -6], [34, -6], [30, -10], [30, -2]] as const) c.rect(dx, dy, 2, 2, GOLD)
    c.sprite(x + 2, y - 1, CAN, MORE)
    soil(c, 26, 10)
    c.rect(30, DECK - 4, 2, 2, BROWN)
    if (t % 3 > 2) c.rect(30, Math.round(6 + (t % 3 - 2) * 4), 1, 1, BLUE)
  },
}

// ---- Now and then ----

/** Sheep over a gate, until his eyes nearly shut. */
const SHEEP = ['..pppppp', 'ggpppppp', 'ggpppppp', '..pppppp', '..g..g..'], JUMP = 1.5
const HEAP = ['......yyyyyyyy......', '....yyyyyyyyyyyy....', '....yyyyyyyyyyyy....', '..yyyyyyyyyyyyyyyy..', '..yyyyyyyyyyyyyyyy..', '..yyyyyyyyyyyyyyyy..', 'yyyyyyyyyyyyyyyyyyyy', 'yyyyyyyyyyyyyyyyyyyy']

// ---- The farm ----

const BARN = ['....rrrr....', '....rrrr....', '..rrrrrrrr..', '..rrrrrrrr..', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr', 'rrrpppppprrr', 'rrrpwwwwprrr', 'rrrpwwwwprrr', 'rrrpwwwwprrr', 'rrrpwwwwprrr', 'rrrpwwwwprrr']

export const farm: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  bare: [],
  ducks: 18,
  hat: STRAW,
  from: -6,
  // Out of a heap of hay that was not as empty as it looked
  arrives: {
    lasts: 2.4,
    pose: t => ({ up: track(t, [0, -14], [0.9, -14], [1.2, 5], [1.45, 0]), squash: track(t, [1.4, 0], [1.5, 2], [1.7, 0]), left: t > 1 && t < 1.5 ? 3 : 0, right: t > 1 && t < 1.5 ? 3 : 0 }),
    eyes: t => (t > 1.1 ? 'happy' : 'open'),
    draw: (c, { t }) => {
      const sinks = Math.round(9 * ease(t, 1.5, 2.3))
      c.sprite(4 + (t < 0.9 && Math.floor(t * 9) % 3 === 0 ? 2 : 0), DECK - 8 + sinks, HEAP, MORE)
      if (t > 0.95 && t < 1.6) for (const [vx, vy] of [[-14, 20], [-6, 26], [8, 24], [16, 18]] as const) c.rect(14 + vx * (t - 0.95), 4 - vy * (t - 0.95) + 30 * (t - 0.95) ** 2, 2, 1, GOLD)
    },
  },
  broods: {
    lasts: 3 * JUMP + 0.6,
    pose: t => ({ x: 1, squash: t > 3 ? 1 : 0 }),
    eyes: t => (t > 3.2 || (t > 1.6 && t % 0.8 < 0.35) ? 'shut' : 'open'),
    draw: (c, { t }) => {
      for (const x of [28, 32]) c.rect(x, DECK - 6, 2, 6, WOOD)
      c.rect(26, DECK - 5, 10, 1, WOOD)
      const p = ((t - 0.3) % JUMP) / JUMP
      if (t > 0.3 && t < 3 * JUMP + 0.3) c.sprite(2 * Math.round((34 - 14 * p) / 2), Math.round(14 - 60 * p * (1 - p)), SHEEP, MORE)
    },
  },
  // A crow takes him for a scarecrow
  bored: [juggles(RED), visit(GRAY)],
  // Rain from a small cloud over the fence, when commands keep failing
  behind: (c, { storm, s }) => {
    for (const x of [-4, 2]) c.rect(x, 4, 2, 8, WOOD)
    for (const y of [5, 9]) c.rect(-6, y, 12, 1, RIM)
    if (storm === 0) return
    c.rect(-6, -8, 12, 4, GRAY)
    c.rect(-2, -10, 6, 2, GRAY)
    for (let i = 0; i < storm * 2; i++) c.rect(-5 + ((i * 5) % 10), -4 + ((s * 22 + i * 5) % 16), 1, 2, BLUE)
  },
  // A sprinkler
  leftOn: (c, s) => {
    c.rect(28, 8, 2, 4, GRAY)
    for (let i = 0; i < 6; i++) {
      const u = (s * 1.1 + i / 6) % 1
      c.rect(Math.round(28 + (i % 2 === 0 ? 6 : -5) * u), Math.round(7 - 20 * u * (1 - u) + 4 * u), 1, 1, BLUE)
    }
  },
  sends: { rows: ['GG....', '.oooo.', 'oooooo', '.oooo.'], inks: { G: GREEN, o: CARROT } },
  prize: { rows: ['..GG..', '.oooo.', '.oooo.', '..oo..'], inks: { G: GREEN, o: CARROT } },
  helper: gardener,
  goal: c => c.sprite(36, DECK - BARN.length, BARN, MORE),
}
