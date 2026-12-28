import { digger, HELMET } from '../clawd'
import { BLUE, DARK, GOLD, GRAY, GREEN, INK, LINE, PALE, PAPER, PURPLE, RED, RIM, SAND, STONE, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { cheers, DECK, HIM, INKS, jumps, lines, pileAt, rests, track, visit, writing } from './play'
import type { Bit, Play, World } from './play'

const LIGHT = '#a39b92', SHADE = '#57514c'

// ---- What he does ----

/** A map, on which the way to the cross draws itself. */
const WAY = [[23, 9], [24, 8], [26, 8], [27, 6], [29, 6]] as const
const think: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 1.5) % 3 === 0 ? 1 : 0 }),
  draw: (c, { t }) => {
    c.rect(22, 4, 12, 8, SAND)
    WAY.forEach(([x, y], i) => t % 4 > 0.4 + i * 0.4 && c.rect(x, y, 1, 1, WOOD))
    if (t % 4 > 2.6) for (const [x, y] of [[30, 4], [32, 4], [31, 5], [30, 6], [32, 6]] as const) c.rect(x, y, 1, 1, RED)
  },
}

/** Old paintings on the wall: a bull, and one of his own forefathers. The torch brings out the one it is held to. */
const BULL = ['r.r....r', 'rrrrrrr.', 'rrrrrrr.', '..rrrrr.', '..r...r.'], FOREFATHER = ['.rrrrrr.', '.r.rr.r.', 'rrrrrrrr', '.rrrrrr.', '.r.rr.r.']
const readAct: Play = {
  pose: t => ({ x: 1, right: track(t % 5, [0, 0], [1.8, 0], [2.3, 5], [4.3, 5], [4.8, 0]) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(26, -4, 10, DECK + 4, STONE)
    const isHigh = y < 5
    c.sprite(27, -2, BULL, { r: isHigh ? RED : SHADE })
    c.sprite(27, 5, FOREFATHER, { r: isHigh ? SHADE : RED })
    c.rect(x + 2, y - 1, 2, 4, WOOD)
    c.rect(x + 2, y - 4, 2, 3, Math.floor(t * 8) % 2 === 0 ? GOLD : RIM)
    if (Math.floor(t * 6) % 2 === 0) c.rect(x + 2, y - 5, 1, 1, GOLD)
  },
}

/** Seconds for one blow with the pickaxe, when in it the pickaxe lands, and after how many the rock is gone. */
const BLOW = 0.9, LANDS = 0.5, BLOWS = 4
const UP = ['..LLLLLL..', 'LL..ww..LL', '....ww....', '....ww....', '....ww....', '....ww....', '....ww....', '....ww....', '....ww....'], DOWN = ['....LL..', '......LL', 'wwwwwwLL', 'wwwwwwLL', '......LL', '....LL..']
const edit: Play = {
  pose: t => ({ x: 1, right: track(t % BLOW, [0, 1], [0.3, 3], [0.4, 3], [LANDS, 0], [0.7, 0], [0.85, 1]) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % BLOW
    const n = Math.floor(t / BLOW) % BLOWS + (p > LANDS ? 1 : 0)
    // Every blow takes some of it, and what is left at the end is a gem
    const high = 8 - n * 2
    c.rect(30, DECK - high, 6, high, STONE)
    if (n < BLOWS) c.rect(32, DECK - 2, 2, 2, BLUE)
    else c.sprite(31, 6 - Math.round(4 * Math.sin(Math.min(1, (p - LANDS) / 0.4) * Math.PI)), ['.bb.', 'bPbb', 'bbbb', '.bb.'], { b: BLUE, P: PAPER })
    if (p > LANDS && p < LANDS + 0.25) for (const [dx, dy] of [[-1, 2], [3, 4], [7, 1]] as const) c.rect(30 + dx, DECK - high - dy, 1, 1, LIGHT)
    if (p > LANDS && p < 0.72) c.sprite(x + 2, y - 2, DOWN, INKS)
    else c.sprite(x - 2, y - 7, UP, INKS)
  },
}

/** Seconds from one blast to the next, and when in that he pushes the handle down. */
const BLAST = 4.2, PUSHES = 1.4
const command: Play = {
  pose: t => {
    const p = t % BLAST
    return { x: 1, right: track(p, [0.8, 1], [1.2, 3], [PUSHES, 0], [PUSHES + 1.2, 0], [PUSHES + 1.6, 1]), left: track(p, [PUSHES, 0], [PUSHES + 0.2, 2], [PUSHES + 1.2, 2], [PUSHES + 1.5, 0]), squash: track(p, [PUSHES + 0.2, 0], [PUSHES + 0.35, 2], [PUSHES + 0.8, 0]) }
  },
  eyes: t => (t % BLAST > PUSHES && t % BLAST < PUSHES + 1 ? 'shut' : t % BLAST > PUSHES + 1.2 && t % BLAST < PUSHES + 2.2 ? 'happy' : 'open'),
  draw: (c, { t, him: { hand: [, y] } }) => {
    const p = t % BLAST
    const since = p - PUSHES - 0.3
    // The box with its handle
    c.rect(23, Math.min(y, 7), 1, 5, LINE)
    c.rect(22, Math.min(y, 7), 4, 1, LINE)
    c.rect(22, 8, 4, 4, RED)
    if (since < 0) {
      c.rect(30, 6, 4, 6, STONE)
      if (Math.floor(t * 10) % 2 === 0 && p > PUSHES) c.rect(29, 10, 1, 1, GOLD)
    } else if (since < 0.15) c.disc(32, 7, 4, GOLD)
    else if (since < 1) for (const [vx, vy] of [[-5, 14], [-1, 19], [3, 13], [5, 17]] as const) c.rect(31 + vx * since, 8 - vy * since + 18 * since * since, 2, 2, STONE)
  },
}

/** A spider on its thread. Seconds from one visit to the next, and when in that he pokes it. */
const VISIT = 5, POKES = 2.8, CEILING = -8
const SPIDER = ['v.vv.v', '.vvvv.', 'vkvvkv', '.vvvv.', 'v....v']
const web: Play = {
  pose: t => ({ x: 1, right: track(t % VISIT, [POKES - 0.4, 0], [POKES, 2], [POKES + 0.3, 2], [POKES + 0.6, 0]), lean: t % VISIT > POKES - 0.1 && t % VISIT < POKES + 0.3 ? 2 : 0 }),
  eyes: t => (t % VISIT > POKES + 0.3 && t % VISIT < POKES + 1.4 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const p = t % VISIT
    const y = track(p, [0, -13], [1.6, 4], [POKES, 4], [POKES + 0.25, 6], [POKES + 1, -13]) + (p > 1.6 && p < POKES ? Math.sin(p * 6) * 0.6 : 0)
    // It comes from no higher than that, so as not to run all over the chat
    const over = Math.max(0, CEILING - Math.round(y))
    c.rect(28, CEILING, 1, Math.round(y) - CEILING, LINE)
    c.sprite(26, Math.round(y) + over, SPIDER.slice(over), { v: PURPLE, k: INK })
  },
}

/** He cuts it into a slab. */
const reply: Play = {
  pose: writing,
  draw: (c, { t }) => {
    c.rect(24, 0, 10, DECK, LIGHT)
    const [x, y] = lines(c, t, [25, 2], [7, 5, 6], SHADE, 3)
    if (Math.floor(t * 6) % 2 === 0) c.rect(x, y - 1, 1, 1, PAPER)
  },
}

/** His backpack, which has to shut. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    c.rect(HIM - 2, DECK - high, 16, high, GREEN)
    for (const x of [HIM, HIM + 10]) c.rect(x, DECK - high, 2, high, RIM)
  },
}

/** Flames that lick this way and that, red around gold. */
const FLAMES = [
  ['...r....', '...rr...', '..rrr...', '..rrrr..', '.rrrrrr.', '.rrryrr.', 'rrryyrrr', 'rryyyyrr', 'rryyyyrr', 'rryyyyrr'],
  ['.....r..', '....rr..', '.r.rrr..', '.rrrrr..', '.rrrrrr.', 'rrrryrr.', 'rrryyrrr', 'rryyyyrr', 'rryyyyrr', 'rryyyyrr'],
  ['........', '..r.....', '..rr..r.', '.rrrr.r.', '.rrrrrr.', '.rryrrrr', 'rrryyrrr', 'rryyyyrr', 'rryyyyrr', 'rryyyyrr'],
] as const
/** A campfire. Under something to toast it burns low. */
const fire = (c: Canvas, s: number, isLow = false): void => {
  const flames: readonly string[] = FLAMES[[0, 1, 2, 1][Math.floor(s * 6) % 4] ?? 0] ?? FLAMES[0]
  c.sprite(24, isLow ? 4 : 0, isLow ? flames.slice(4) : flames, INKS)
  // A spark now and then
  const p = (s * 0.7) % 1
  if (!isLow && p < 0.5) c.rect(26 + 4 * (Math.floor(s * 0.7) % 2), Math.round(-3 - 12 * p), 1, 1, GOLD)
  c.rect(23, 10, 10, 2, WOOD)
}
const idle = rests(s => ({ x: Math.sin(s * 0.5) > 0 ? 1 : 0 }), (c, { s }) => fire(c, s))

/** His lantern has gone out, and so does every match. */
const stuck: Play = {
  pose: t => ({ right: track(t % 2.4, [0, 0], [0.3, 3], [2, 3], [2.3, 0]), x: 1 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % 2.4
    c.rect(x + 2, y, 4, 1, RIM)
    if (p > 0.5 && p < 1.5) c.rect(x + 6, y - 2 - (Math.floor(t * 9) % 2), 2, 3, GOLD)
    else if (p >= 1.5 && p < 2.2) c.rect(x + 6, Math.round(y - 2 - (p - 1.5) * 8), 2, 2, GRAY)
  },
}

// ---- Now and then ----

/** Down on a rope. */
const arrives: Bit = {
  lasts: 2.2,
  pose: t => ({ up: track(t, [0, 20], [0.7, 9], [0.9, 9], [1.4, 0]), squash: track(t, [1.35, 0], [1.45, 2], [1.7, 0]), left: t < 1.4 ? 3 : 0, right: t < 1.4 ? 3 : 0 }),
  eyes: t => (t > 1.5 ? 'happy' : 'open'),
  draw: (c, { t, him: { top } }) => {
    const end = Math.round(track(t, [1.5, top], [2.1, -22]))
    c.rect(13, -22, 2, Math.max(0, Math.min(end, top) + 22), RIM)
  },
}
/** He knocks on the rock, and it knocks back. */
const KNOCKS = [0.6, 1, 1.4], BACK = [2.4, 2.8, 3.2]
const broods: Bit = {
  lasts: 4.6,
  pose: t => ({ x: 1, right: KNOCKS.some(at => t > at && t < at + 0.15) ? 2 : 1, lean: KNOCKS.some(at => t > at && t < at + 0.15) ? 2 : t > 2.4 && t < 4.2 ? -2 : 0, up: t > 2.4 && t < 2.55 ? 2 : 0 }),
  draw: (c, { t }) => {
    const isBack = BACK.some(at => t > at && t < at + 0.15)
    c.rect(26 + (isBack ? 2 : 0), 0, 8, 12, STONE)
    c.rect(26 + (isBack ? 2 : 0), 0, 2, 4, undefined)
    if (KNOCKS.some(at => t > at && t < at + 0.2)) for (const y of [4, 8]) c.rect(24, y, 1, 1, PAPER)
    if (isBack) for (const y of [2, 6, 10]) c.rect(24, y, 2, 1, GOLD)
  },
}
/** A marshmallow over the fire. */
const toast: Bit = {
  lasts: 5.5,
  pose: () => ({ x: 1, right: 3 }),
  eyes: t => (t > 4 ? 'happy' : 'open'),
  draw: (c, { t, s, him: { hand: [x, y] } }) => {
    fire(c, s, true)
    c.rect(x + 2, y, 6, 1, WOOD)
    if (t < 4.6) c.rect(x + 6, y - 2, 4, 3, t < 2 ? PAPER : t < 3.2 ? SAND : RIM)
    if (t > 2.4 && t < 4) c.rect(x + 7, y - 5 - (Math.floor(t * 5) % 3), 1, 2, PALE)
  },
}

// ---- The cave ----

/** With its flame, which flickers. */
const LANTERN = [
  ['..gg..', '..gg..', '.gggg.', 'gggggg', 'gyyyyg', 'gyppyg', 'gyppyg', 'gyyyyg', 'gggggg', '.gggg.'],
  ['..gg..', '..gg..', '.gggg.', 'gggggg', 'gyyyyg', 'gyyyyg', 'gyppyg', 'gyyyyg', 'gggggg', '.gggg.'],
] as const
const CHEST = ['..y.yy.y....', '.yyyyyyyyyy.', '.yyyyyyyyyy.', 'wwwwwwwwwwww', 'wwwwwyywwwww', 'wwwwwyywwwww', 'dddddddddddd', 'wwwwwwwwwwww', 'wwwwwwwwwwww']

export const cave: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  // There is something beside him in nearly all of them
  bare: [],
  ducks: 16,
  hat: HELMET,
  arrives,
  from: -6,
  broods,
  bored: [toast, visit(PURPLE)],
  // A drip that fills a bucket
  leftOn: (c, s) => {
    const p = s % 1.2
    if (p < 0.7) c.rect(29, Math.round(-8 + 40 * p * p), 1, 2, BLUE)
    c.rect(26, 7, 8, 5, GRAY)
    c.rect(28, 7, 4, 1, p > 0.7 && p < 0.85 ? PAPER : BLUE)
  },
  // A note in a mine cart, and a gem in return
  sends: { rows: ['..pp....', 'gggggggg', 'gggggggg', '.gggggg.', '.ll..ll.'], inks: { p: PAPER, g: GRAY, l: LINE }, isLow: true },
  prize: { rows: ['.bbbb.', 'bbppbb', '.bbbb.', '..bb..'], inks: { b: BLUE, p: PAPER } },
  // A lantern on a cord from the rock above. Pebbles come down when commands keep failing.
  behind: (c, { act, storm, s }) => {
    for (let i = 0; i < storm * 2; i++) c.rect([22, 2, 32, 12, 26, 8][i] ?? 0, -12 + ((s * 26 + i * 9) % 24), 2, 2, LIGHT)
    c.rect(-6, -12, 10, 2, STONE)
    c.rect(-4, -10, 6, 2, STONE)
    const isOut = act === 'stuck' && s % 3 > 0.2
    c.sprite(-4, -8, LANTERN[Math.floor(s * 5) % 9 === 0 ? 1 : 0] ?? LANTERN[0], { g: GRAY, y: isOut ? SHADE : GOLD, p: isOut ? SHADE : PAPER })
  },
  helper: digger,
  // A chest full of gold
  goal: c => c.sprite(36, DECK - CHEST.length, CHEST, { ...INKS, d: DARK }),
}
