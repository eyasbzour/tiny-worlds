import { BERET, sketcher } from '../clawd'
import { BLUE, CLAY, DARK, GOLD, GRAY, INK, LINE, NAVY, PALE, PAPER, RED, RIM, STONE, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, HIM, INKS, juggles, jumps, lines, pileAt, track, writing, zzz } from './play'
import type { Bit, Play, World } from './play'

// ---- The easel, and what is on it ----

/** Each letter is a stroke, two dots wide and high. */
const PICTURES = [
  ['bbbyb', 'bGbbb', 'GGGbG', 'GGGGG'], // hills
  ['yyyyy', 'ckckc', 'ccccc', 'cycyc'], // himself
  ['bbpbb', 'bpppb', 'wwwww', 'BBBBB'], // a ship
] as const
const PAINTS = { ...INKS, c: CLAY, B: NAVY }
const STROKES = 20
const [LEFT_EDGE, HIGH] = [24, 8]
const easel = (c: Canvas): void => {
  c.rect(28, -2, 2, 2, WOOD)
  for (const x of [26, 30]) c.rect(x, HIGH, 2, DECK - HIGH, WOOD)
  c.rect(LEFT_EDGE, HIGH, 10, 1, WOOD)
  c.rect(LEFT_EDGE, 0, 10, HIGH, PAPER)
}
/** The first so many strokes of a picture. */
const paint = (c: Canvas, which: number, strokes: number): void =>
  [...(PICTURES[which % PICTURES.length] ?? PICTURES[0]).join('')].forEach((one, i) => i < strokes && c.rect(LEFT_EDGE + (i % 5) * 2, Math.floor(i / 5) * 2, 2, 2, PAINTS[one as keyof typeof PAINTS]))
const brush = (c: Canvas, [x, y]: readonly [number, number], color: string): void => {
  c.rect(x + 1, y, 2, 1, RIM)
  c.rect(x + 3, y - 1, 1, 2, color)
}

// ---- What he does ----

/** An empty canvas. */
const MARK = ['.lll.', '...ll', '..ll.', '.....', '..ll.']
const think: Play = {
  pose: (t, s) => ({ x: Math.sin(s * 1.3) > -0.3 ? 1 : 0, right: Math.floor(t * 1.2) % 3 === 0 ? 2 : 0 }),
  draw: (c, { t }) => {
    easel(c)
    if (t % 3 > 0.6) c.sprite(26, 1, MARK, INKS)
  },
}

/** He takes the measure of a flower, with one eye shut and his brush held out. */
const FLOWER = ['.rr.rr..', '.rryrr..', '..rrr...', '...G....', '...GG...', '..bbbb..', '.bbbbbb.', '.bbbbbb.', '.bbbbbb.', '..bbbb..']
const readAct: Play = {
  pose: t => ({ right: track(t % 3, [0, 1], [0.8, 3], [1.5, 3], [2.4, 1]) }),
  eyes: () => 'wink',
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.sprite(27, 2, FLOWER, INKS)
    c.rect(x + 2, y - 4, 1, 6, RIM)
    c.rect(x + 2, y - 5, 1, 2, Math.floor(t) % 2 === 0 ? RED : BLUE)
  },
}

/** Seconds for a stroke. When the picture is finished he looks at it for a moment, and starts another. */
const STROKE = 0.2, LOOKS = 7
const edit: Play = {
  pose: t => {
    const n = Math.floor(t / STROKE) % (STROKES + LOOKS)
    return { x: 1, right: n < STROKES ? 3 - Math.floor(n / 5) + (n % 2) * 0.6 : 0, lean: 0 }
  },
  eyes: t => (Math.floor(t / STROKE) % (STROKES + LOOKS) > STROKES ? 'happy' : 'open'),
  draw: (c, { t, him: { hand } }) => {
    const n = Math.floor(t / STROKE)
    const which = Math.floor(n / (STROKES + LOOKS))
    easel(c)
    paint(c, which, n % (STROKES + LOOKS))
    brush(c, hand, [RED, GOLD, BLUE][Math.floor(n / 4) % 3] ?? RED)
  },
}

/** Seconds from one bucket of paint to the next, and when he throws it. */
const BUCKET = 3.6, SWINGS = 1.2
const SPLAT = ['..rr......', '.rrrr.yy..', 'rrrrrryyyb', '.rrrryyybb', '..rr.yy.bb', 'r.bb....b.', '..bbb.yy..', '...b......']
const command: Play = {
  pose: t => ({ x: 1, right: track(t % BUCKET, [0.6, 0], [1, -1], [SWINGS, 4], [SWINGS + 0.5, 4], [SWINGS + 0.9, 0]), lean: t % BUCKET > SWINGS && t % BUCKET < SWINGS + 0.4 ? 2 : 0 }),
  eyes: t => (t % BUCKET > SWINGS + 0.4 && t % BUCKET < SWINGS + 1.8 ? 'happy' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % BUCKET - SWINGS
    easel(c)
    if (p > 0.15) c.sprite(LEFT_EDGE, 0, SPLAT, INKS)
    // It runs down a little
    if (p > 0.5) for (const [at, color] of [[25, RED], [30, GOLD], [33, BLUE]] as const) c.rect(at, 5, 1, Math.min(3, Math.floor((p - 0.5) * 3)), color)
    if (p > 0 && p < 0.15) c.rect(x + 2, y - 1, 4, 3, RED)
    if (p < 0) {
      c.rect(x, y + 2, 4, 3, GRAY)
      c.rect(x, y + 1, 4, 1, RED)
    } else if (p < 0.9) c.rect(x + 1, y - 1, 3, 4, GRAY)
  },
}

/** A walk past other people's pictures. Seconds for each. */
const HANGS = 1.6
const web: Play = {
  pose: t => ({ x: t % HANGS < 0.3 ? 0 : 1, right: track(t % HANGS, [0, 2], [0.3, 0]) }),
  eyes: t => (Math.floor(t / HANGS) % 3 === 1 && t % HANGS > 0.5 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const n = Math.floor(t / HANGS)
    // The next one comes up behind the frame
    const from = track(t % HANGS, [0, STROKES], [0.3, 0])
    c.rect(22, -2, 14, 12, GOLD)
    c.rect(LEFT_EDGE, 0, 10, HIGH, PAPER)
    paint(c, n, STROKES - 5 * Math.round(from / 5))
  },
}

const reply: Play = {
  pose: writing,
  draw: (c, { t, him: { hand } }) => {
    easel(c)
    lines(c, t, [25, 1], [8, 6, 7], INK)
    brush(c, hand, INK)
  },
}

/** The last bit of paint out of a tube. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    c.rect(HIM - 2, DECK - high, 14, high, PALE)
    c.rect(HIM - 2, DECK - high, 2, high, GRAY)
    c.rect(HIM + 12, DECK - Math.min(2, high), 2, Math.min(2, high), LINE)
    // Out it comes, more with every jump
    c.rect(HIM + 14, DECK - 2, 2 + (4 - Math.min(4, high)) * 4, 2, RED)
  },
}
const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: Math.sin(s * 0.5) > -0.5 ? 1 : 0 }),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s, seed }) => {
    if (t > ASLEEP) return zzz(c, s)
    easel(c)
    paint(c, seed, STROKES)
  },
}

/** His paint has dried up. He shakes the pot, and nothing comes. */
const stuck: Play = {
  pose: t => ({ x: 1, right: 2 + (t % 2 < 1.1 ? 1.5 * Math.sin(t * 22) : 0) }),
  eyes: t => (t % 4 > 3 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    easel(c)
    c.rect(x, y - 3, 4, 3, GRAY)
    c.rect(x, y, 4, 1, DARK)
    if (t % 2 > 1.1) c.rect(x + 1, Math.round(y + 2 + (t % 2 - 1.1) * 8), 1, 1, DARK)
  },
}

// ---- Now and then ----

/** In from the side, with his easel under his arm. */
const comes = (t: number): number => 2 * Math.round(track(t, [0, 34], [1.5, 0]) / 2)
const arrives: Bit = {
  lasts: 2.1,
  pose: t => ({ lean: comes(t), up: t < 1.5 ? Math.floor(t * 7) % 2 : 0, x: t < 1.5 ? -1 : 1 }),
  eyes: t => (t > 1.6 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    c.dx += comes(t)
    easel(c)
    c.dx -= comes(t)
  },
}
/** Another sketch, and another ball of paper. */
const CRUMPLES = 1.3
const broods: Bit = {
  lasts: 4 * CRUMPLES,
  pose: t => ({ x: 1, right: t % CRUMPLES < 0.7 ? 1 + Math.sin(t * 14) : 3 }),
  eyes: t => (t % CRUMPLES > 0.7 && t % CRUMPLES < 1 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand } }) => {
    const [n, p] = [Math.floor(t / CRUMPLES), t % CRUMPLES]
    easel(c)
    if (p < 0.8) {
      for (let i = 0; i < Math.floor(p * 10); i++) c.rect(25 + ((i * 5 + n) % 8), 1 + ((i * 3) % 6), 2, 1, GRAY)
      brush(c, hand, INK)
    } else c.rect(24 + 2 * Math.round((p - 0.8) * 8), Math.round(2 - 30 * (p - 0.8) * (0.55 - (p - 0.8)) + 12 * (p - 0.8)), 3, 3, PAPER)
    for (let i = 0; i < n; i++) c.rect(22 + i * 5, DECK - 3, 3, 3, i % 2 === 0 ? PAPER : PALE)
  },
}
/** If he can't paint anything else, he paints himself a moustache. */
const moustache: Bit = {
  lasts: 5,
  pose: t => ({ right: t < 1.6 ? 1 + Math.sin(t * 9) * 0.6 : 0 }),
  eyes: t => (t < 1.6 ? 'open' : t > 2 && t < 4.4 ? 'happy' : 'open'),
  draw: (c, { t, him: { eye: [x, y], hand } }) => {
    if (t < 1.6) brush(c, [hand[0], hand[1]], DARK)
    const wide = t > 4.6 ? 0 : Math.round(2 * track(t, [0.3, 0], [1.5, 2]))
    if (wide > 0) {
      c.rect(x - 3 - wide, y + 3, wide * 2, 1, DARK)
      if (wide > 3) for (const at of [x - 8, x + 1]) c.rect(at, y + 2, 1, 1, DARK)
    }
  },
}
/** A drop of paint from above, right on his beret. */
const drip: Bit = {
  lasts: 4,
  pose: t => ({ squash: track(t, [0.75, 0], [0.85, 2], [1.1, 0]), lean: t > 2.6 && t < 3.4 ? 2 * (Math.floor(t * 10) % 2) : 0 }),
  eyes: t => ((t > 0.8 && t < 1.3) || (t > 2.6 && t < 3.4) ? 'shut' : 'open'),
  draw: (c, { t, him: { top } }) => {
    if (t < 0.8) c.rect(12, Math.round(-22 + (top + 20) * (t / 0.8) ** 2), 4, 3, BLUE)
    else if (t < 2.8) {
      const runs = Math.min(4, Math.floor((t - 0.8) * 4))
      c.rect(10, top, 8, 2, BLUE)
      c.rect(16, top, 2, 2 + runs, BLUE)
    } else if (t < 3.4) for (const [vx, vy] of [[-16, 8], [-9, 14], [9, 14], [16, 8]] as const) c.rect(14 + vx * (t - 2.8), top - vy * (t - 2.8) + 20 * (t - 2.8) ** 2, 2, 1, BLUE)
  },
}

// ---- The studio ----

/** Clawd, in gold. */
const STATUE = ['..yyyyyyyy..', '..ykyyyyky..', '..ykyyyyky..', 'yyyyyyyyyyyy', 'yyyyyyyyyyyy', '..yyyyyyyy..', '..y.y..y.y..', '..y.y..y.y..']

export const painter: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  // There is an easel beside him in nearly all of them
  bare: [],
  ducks: 16,
  hat: BERET,
  arrives,
  from: -4,
  broods,
  bored: [moustache, drip, juggles(BLUE)],
  // A picture hung up to dry
  leftOn: (c, s) => {
    c.rect(22, -2, 14, 1, LINE)
    c.rect(24 + (Math.sin(s) > 0.6 ? 2 : 0), -1, 8, 8, PAPER)
    c.sprite(24 + (Math.sin(s) > 0.6 ? 2 : 0), -1, ['..bbbb..', '.bbbbbb.', '.bbyybb.', '.bbbbbb.', '.GGbbGG.', '.GGGGGG.'], INKS)
    if (s % 1.6 < 0.6) c.rect(28, Math.round(8 + (s % 1.6) * 6), 1, 1, BLUE)
  },
  // A blob of paint, and a small picture in return
  sends: { rows: ['.rrr..', 'rrrrr.', 'rrrrrr', '.rrrr.'], inks: { r: RED } },
  prize: { rows: ['yyyyyy', 'ybbbby', 'yGGGGy', 'yyyyyy'], inks: INKS },
  // A big jar of brushes. Paint drips from above when commands keep failing.
  behind: (c, { storm, s }) => {
    for (const [x, y, color] of [[-4, 2, RED], [-2, 0, GOLD], [0, 1, BLUE]] as const) {
      c.rect(x, y, 2, 4 - y, color)
      c.rect(x, 4, 1, 4, RIM)
    }
    c.rect(-4, 8, 6, 4, GRAY)
    for (let i = 0; i < storm * 2; i++) c.rect([22, 2, 34, 10, 26, 6][i] ?? 0, -12 + ((s * 22 + i * 9) % 24), 1, 2, [RED, GOLD, BLUE][i % 3])
  },
  helper: sketcher,
  // His masterpiece
  goal: c => {
    c.sprite(36, 0, STATUE, INKS)
    c.rect(36, 8, 12, 1, PALE)
    c.rect(38, 9, 8, 3, STONE)
  },
}
