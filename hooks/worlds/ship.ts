import type { Act } from '../../types'
import { RING, swimmer } from '../clawd'
import { BLUE, CLAY, COLUMNS, DARK, GOLD, GRAY, GREEN, INK, LINE, PALE, PAPER, RED, RIM, SAND, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { bubble, cheers, DECK, ease, HIM, INKS, jumps, lines, pileAt, rests, track, visit, WATER, writing } from './play'
import type { Bit, Play, World } from './play'

/** Darker than any paper or hat, so that the sail stays behind him. */
const SAIL = '#b9ab8c'
const FOG = '#55625d', GLASS = '#2c3a66'

// ---- What he does ----

const think: Play = {
  pose: (_, s) => ({ x: Math.sin(s * 0.9) > -0.6 ? 1 : 0 }),
  draw: (c, { t }) => bubble(c, t, 22, -8),
}

/** How many dots the far end of the telescope is lower than his eye. */
const aim = (t: number): number => track(t % 6.4, [1.6, 0], [2.1, -4], [4.8, -4], [5.4, 0])
const readAct: Play = {
  pose: t => ({ right: 1 - Math.round(aim(t) / 4) }),
  eyes: () => 'wink',
  draw: (c, { t, him: { eye: [x, y] } }) => {
    // Pulled out in one go
    const long = Math.round(track(t, [0.15, 4], [0.4, 14]))
    const at = (i: number): number => y + Math.round((aim(t) * i) / 12)
    for (let i = 0; i < long; i++) {
      const isEnd = i > long - 3
      c.rect(x + i, at(i) - (isEnd ? 1 : 0), 1, isEnd ? 3 : 2, isEnd ? PALE : i < 2 ? GOLD : GRAY)
    }
    // His arm goes along under it, and his hand around it
    const [from, to] = [HIM + 12 - x, HIM + 16 - x]
    for (let i = from; i < to + 2 && long > to + 4; i++) c.rect(x + i, i < to ? at(i) + 2 : at(i), 1, i < to ? 2 : 4, CLAY)
  },
}

/** Seconds for one blow of the hammer, when in it the hammer lands, and for a whole nail. */
const BLOW = 0.9, LANDS = 0.5, NAIL = BLOW * 2 + 0.8
/** How far a nail sticks out before the first blow, and after each. */
const STICKS = [4, 2, 0] as const
const blowAt = (t: number): readonly [number, number] => {
  const n = Math.min(1, Math.floor((t % NAIL) / BLOW))
  return [n, (t % NAIL) - n * BLOW]
}
/** The hammer raised, on its way, and down. */
const UP = ['LLLLL', 'LLLLL', '..w..', '..w..', '..w..', '..w..'], HALF = ['..LL..', '.LLLL.', '..LLLL', '..wLL.', '.w....', 'w.....'], FLAT = ['....LL', 'wwwwLL', '....LL', '....LL']
const edit: Play = {
  pose: t => {
    const [n, p] = blowAt(t)
    const after = STICKS[n + 1] ?? 0
    return { right: track(p, [0, 1], [0.3, 2], [0.4, 2], [LANDS, after - 1], [0.7, after - 1], [0.85, 1]), x: 1 }
  },
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const [n, p] = blowAt(t)
    const sticks = STICKS[p < LANDS ? n : n + 1] ?? 0
    if (sticks > 0) c.rect(26, DECK - sticks, 2, sticks, LINE)
    c.rect(25, DECK - sticks - 1, 4, 1, PALE)
    if (p > LANDS && p < 0.72) c.sprite(x + 2, y - 1, FLAT, INKS)
    else if ((p > 0.42 && p <= LANDS) || (p >= 0.72 && p < 0.8)) c.sprite(x + 1, y - 5, HALF, INKS)
    else c.sprite(x - 1, y - 6, UP, INKS)
  },
}

/** Seconds from lighting one shot to the next, and when in that it goes off. */
const SHOT = 4, BOOM = 1.7
const CANNON = ['.ggggggggll', 'gggggggggll', 'gggggggggll', '.gggwwggg..', '...wrrw....', '...wrrw....', '....ww.....']
const command: Play = {
  pose: t => {
    const p = t % SHOT
    // He covers his ears
    const ears = track(p, [0.5, 0], [0.7, 1], [BOOM + 0.8, 1], [BOOM + 1, 0])
    return { left: ears, right: ears, squash: track(p, [BOOM - 0.4, 0], [BOOM - 0.2, 1], [BOOM + 0.05, 2], [BOOM + 0.5, 0]), x: p < 0.6 ? 1 : 0 }
  },
  eyes: t => (t % SHOT > 0.9 && t % SHOT < BOOM + 0.8 ? 'shut' : t % SHOT > BOOM + 1 && t % SHOT < BOOM + 1.9 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const p = t % SHOT
    const since = p - BOOM
    c.sprite(23 - (since > 0 ? track(since, [0, 2], [0.4, 0]) : 0), 5, CANNON, { ...INKS, r: RIM })
    // The fuse, and what comes of it
    if (p < BOOM && p > 0.3) c.rect(24, 3 + (Math.floor(t * 8) % 2), 1, 1, GOLD)
    if (since > 0 && since < 0.12) c.disc(35, 6, 2, GOLD)
    if (since > 0.12 && since < 0.9) c.disc(34 + since * 2, 6 - since * 5, since < 0.55 ? 2 : 1, PALE)
  },
}

/** Seconds from one cast to the next, when something bites, and when he pulls it out. */
const CAST = 6, BITES = 3, PULLS = 3.6
const CATCHES: readonly (readonly string[])[] = [
  ['.bb.', 'bkbb', 'bbbb', '.bb.', 'b..b'], // a fish
  ['ww..', 'ww..', 'wwww', 'wwww'], // a boot
  ['.ll.', '.pp.', 'pppp', 'pppp', 'pppp'], // a bottle
]
const web: Play = {
  pose: t => {
    const p = t % CAST
    return { right: track(p, [PULLS, 0], [PULLS + 0.3, 3], [CAST - 0.4, 3], [CAST, 0]), lean: track(p, [BITES, 0], [BITES + 0.2, 2], [PULLS, 2], [PULLS + 0.2, -2], [PULLS + 0.7, 0]), x: 1 }
  },
  eyes: t => (t % CAST > PULLS + 0.4 && t % CAST < CAST - 0.5 ? 'happy' : 'open'),
  draw: (c, { t, seed, him: { hand: [x, y] } }) => {
    const p = t % CAST
    const tip = track(p, [0, 3], [BITES, 3], [BITES + 0.2, 5], [PULLS, 5], [PULLS + 0.3, 0], [CAST - 0.4, 0], [CAST, 3])
    c.line(x + 2, y, 34, tip, RIM)
    const isOut = p > PULLS && p < CAST - 0.4
    const end = isOut ? track(p, [PULLS, WATER], [PULLS + 0.4, 6]) : WATER - 4 + (p > BITES ? Math.floor(p * 10) % 2 : 0)
    c.rect(34, tip + 1, 1, Math.max(0, end - tip - 1), LINE)
    if (isOut) c.sprite(32, end, CATCHES[(Math.floor(t / CAST) + seed) % CATCHES.length] ?? [], INKS)
    else {
      c.rect(34, end, 2, 2, RED)
      c.rect(34, end + 2, 2, 2, PAPER)
    }
  },
}

const reply: Play = {
  pose: writing,
  draw: (c, { t }) => {
    c.rect(22, 0, 6, 8, PAPER)
    lines(c, t, [23, 2], [4, 4, 3], GRAY)
  },
}

const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    for (let i = 0; i < high; i++) c.rect(HIM - 2, DECK - high + i, 16, 1, i % 2 === 0 ? PAPER : LINE)
  },
}

const idle = rests(s => ({ x: Math.sin(s * 0.5) > 0.8 ? 1 : Math.sin(s * 0.5) < -0.8 ? -1 : 0 }))

/** Fog, and his horn in it. */
const HORN = ['.....yy', 'wyyyyyy', 'wyyyyyy', '.....yy']
const stuck: Play = {
  pose: t => ({ right: 1, x: 1, squash: t % 2.4 > 0.4 && t % 2.4 < 1.2 ? 1 : 0 }),
  eyes: t => (t % 2.4 > 0.4 && t % 2.4 < 1.2 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    for (const [i, row] of [-10, -4].entries()) c.rect(2 * Math.round(10 + 2.5 * Math.sin(t * 0.7 + i * 2)) + i * 4, row, 12, 2, FOG)
    c.sprite(x + 2, y - 2, HORN, INKS)
    if (t % 2.4 > 0.4 && t % 2.4 < 1.2) for (const dy of [-3, 0, 3]) c.rect(x + 11 + 2 * (Math.floor(t * 8) % 2), y + dy, 2, 1, GOLD)
  },
}

// ---- Now and then ----

/** Over the rail, and dripping wet. */
const arrives: Bit = {
  lasts: 2.4,
  pose: t => ({ up: track(t, [0, -14], [0.5, -8], [0.8, -8], [1.2, 4], [1.45, 0]), squash: track(t, [1.4, 0], [1.5, 2], [1.7, 0]), lean: t > 1.7 && t < 2.2 ? 2 * (Math.floor(t * 10) % 2) : 0 }),
  eyes: t => (t < 0.9 ? 'open' : t > 1.6 && t < 2.2 ? 'shut' : 'happy'),
  draw: (c, { t }) => {
    if (t > 0.9) for (let i = 0; i < 5; i++) {
      const u = (t * 1.6 + i / 5) % 1
      c.rect(5 + i * 4 + (t > 1.7 ? (i - 2) * 2 * u : 0), Math.round(1 + 10 * u), 1, 2, BLUE)
    }
  },
}
/** The compass goes round and round, and in the end so does he. */
const broods: Bit = {
  lasts: 5,
  pose: t => ({ x: t < 3.2 ? Math.sin(t * t * 1.5) : 0, lean: t > 3.2 && t < 4.7 ? 2 * Math.round(Math.sin(t * 5)) : 0 }),
  eyes: t => (t > 3.2 && t < 4.7 ? 'shut' : 'open'),
  draw: (c, { t, him: { top } }) => {
    const [x, y] = [28, -2]
    c.disc(x, y, 6, GOLD)
    c.disc(x, y, 5, GLASS)
    // A needle with two ends, or it would be a clock. It stays out of the characters that the rim is in.
    const at = t * t * 1.5
    for (const [way, color] of [[1, RED], [-1, PAPER]] as const) for (const far of [1, 2, 3]) c.rect(x - 0.5 + way * far * Math.cos(at), Math.max(y - 2, y - 0.5 + way * far * Math.sin(at)), 2, 2, color)
    if (t > 3.2 && t < 4.7) for (let i = 0; i < 3; i++) c.rect(13 + 2 * Math.round(4 * Math.cos(t * 5 + i * 2.1)), top - 3 + Math.round(Math.sin(t * 5 + i * 2.1)), 2, 1, GOLD)
  },
}
/** The deck needs a scrub. */
const mop: Bit = {
  lasts: 5,
  pose: t => ({ x: 1, right: 1 + Math.sin(t * 5), left: 1 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const at = 24 + 2 * Math.round(1 + Math.sin(t * 5))
    c.line(x + 1, y - 3, at, DECK - 3, RIM)
    c.rect(at - 1, DECK - 3, 4, 3, PALE)
    if (Math.sin(t * 5) > 0.6) c.rect(at + 4, DECK - 4, 1, 1, BLUE)
  },
}
/** All that waiting, for a boot. */
const boot: Bit = { ...web, lasts: CAST, eyes: t => (t > PULLS + 0.5 && t < CAST - 0.5 ? 'shut' : 'open'), draw: (c, at) => web.draw?.(c, { ...at, seed: 1 }) }

// ---- The ship ----

/** Goes evenly from one height to the next, along `x`. */
const along = (x: number, ...stops: readonly (readonly [number, number])[]): number => Math.round(track(x, ...stops))
const STERN = -6, BOW = 33
/** High at the back, and up to a point in front. */
const hull = (c: Canvas): void => {
  for (let x = STERN; x <= BOW; x++) {
    const top = x < 0 ? DECK - 4 : along(x, [25, DECK], [29, DECK - 2], [BOW, DECK - 6])
    const end = along(x, [STERN, WATER - 3], [-3, WATER], [19, WATER], [26, WATER - 4], [BOW, DECK - 3])
    c.rect(x, top, 1, end - top, WOOD)
    c.rect(x, WATER - 2, 1, end - WATER + 2, DARK)
    if (x < 0 || x > 25) c.rect(x, top, 1, 1, RIM)
  }
  c.rect(0, DECK + 2, 25, 1, RIM)
  c.rect(-4, DECK, 2, 2, GOLD)
}
/** Clawd himself, on the sail. */
const EMBLEM = ['rrrrrr', 'r.rr.r', 'rrrrrr', '.r..r.']
/** `set` is how far the sail is let down from its roll, 0 to 1. */
const sail = (c: Canvas, s: number, set: number): void => {
  c.rect(0, -10, 2, 18, RIM)
  // The wind comes from behind, so the flag and the sail both go forward
  c.rect(2, -10, 4, 2, RED)
  c.rect(set > 0.5 && Math.floor(s * 3) % 2 === 0 ? 6 : 4, -9, 2, 1, RED)
  const high = 2 + Math.round(set * 8)
  for (let i = 0; i < high; i++) c.rect(STERN + (set > 0.9 && i > 1 && i < high - 2 ? 2 : 0), -7 + i, 12, 1, SAIL)
  if (set > 0.9) c.sprite(-1, -4, EMBLEM, INKS)
}
/** The sail is rolled up while he rests. */
const setIn = (act: Act): number => (act === 'done' || act === 'idle' ? 0 : 1)
/** How far up his hand is, on the bar with which he steers. */
const steers = (s: number): number => 1 + Math.round(Math.sin(s * 0.9))
const PALM = ['..GGG..GGG..', '.GGGGGGGGGG.', 'GGG..ww..GGG', 'GG...ww...GG', '.....ww.....', '.....ww.....', '....ww......', '....ww......', '....ww......', '....ww......']

export const ship: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.4), idle, stuck },
  bare: ['think', 'done', 'idle'],
  ducks: 16,
  from: STERN,
  arrives,
  broods,
  bored: [visit(PAPER), mop, boot],
  // A line in the water
  leftOn: (c, s) => {
    c.line(26, DECK - 1, 34, 2, RIM)
    c.rect(34, 3, 1, WATER - 7, LINE)
    c.rect(34, WATER - 4 + (Math.floor(s * 1.5) % 2), 2, 2, RED)
  },
  // A message in a bottle, and a fish in return
  sends: { rows: ['GGGGGG..', 'GppppGww', 'GGGGGG..'], inks: { G: GREEN, p: PAPER, w: WOOD }, isLow: true },
  prize: { rows: ['.bbb.b', 'bkbbbb', '.bbb.b'], inks: { b: BLUE, k: INK } },
  behind: (c, { act, was, age, s }) => {
    // The far side, in front of which one sees his legs
    c.rect(0, DECK - 4, 28, 4, DARK)
    sail(c, s, setIn(was) + (setIn(act) - setIn(was)) * ease(age, 0, 0.6))
    c.line(-2, DECK - 5, HIM - 2, DECK - 5 - steers(s), RIM)
  },
  front: hull,
  rest: s => ({ left: steers(s) }),
  helper: swimmer,
  // A small island with one palm
  goal: c => {
    c.sprite(34, WATER - 12, PALM, INKS)
    c.rect(36, WATER - 2, 10, 1, SAND)
    c.rect(34, WATER - 1, 14, 1, SAND)
  },
  // The water is the message box's own line, in its own gray. It ripples a little behind the ship, and all along when commands keep failing.
  line: (c, { act, crew, storm, s }) => {
    if (act !== 'done' && act !== 'idle') for (const i of [0, 1]) c.letter(-6 - Math.max(0, ...crew.map(({ place }) => place + 1)) * (RING + 2) - 2 * (Math.floor(s * 3 + i * 3) % 6), WATER, '~', 'promptBorder')
    if (storm > 0) for (let i = 0; i < COLUMNS; i++) if ((i * 5 + Math.floor(s * 4)) % 7 < storm) c.letter(i * 2 - c.dx, WATER, '~', 'promptBorder')
  },
}
