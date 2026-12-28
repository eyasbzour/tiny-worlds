import { apprentice, FROG, POINTED } from '../clawd'
import { BLUE, GOLD, GRAY, GREEN, INK, LINE, MINT, PALE, PAPER, PURPLE, RED, SAND, STONE, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, HIM, INKS, jumps, lines, pileAt, puffs, track, visit, zzz } from './play'
import type { Play, World } from './play'

/** A few sparks around a spot, which fly apart. */
const sparks = (c: Canvas, t: number, x: number, y: number, color = GOLD): void => {
  if (t < 0 || t > 0.5) return
  for (const [vx, vy] of [[-12, -8], [0, -14], [12, -8], [-10, 6], [10, 6]] as const) c.rect(x + vx * t, y + vy * t, 1, 1, color)
}
const wand = (c: Canvas, [x, y]: readonly [number, number], isLit: boolean): void => {
  c.line(x + 1, y, x + 4, y - 3, WOOD)
  if (isLit) c.rect(x + 4, y - 4, 2, 2, GOLD)
}
/** A kettle with something in it that never keeps still. */
const kettle = (c: Canvas, s: number, color: string): void => {
  c.rect(24, 6, 12, 5, GRAY)
  c.rect(26, 11, 8, 1, GRAY)
  c.rect(25, 5, 10, 1, color)
  c.rect(26 + 2 * (Math.floor(s * 4) % 4), 4, 2, 1, color)
}

// ---- What he does ----

/** What he sees in his crystal ball keeps changing. */
const think: Play = {
  pose: t => ({ x: 1, right: 1 + Math.sin(t * 2), left: 1 - Math.sin(t * 2) }),
  draw: (c, { t }) => {
    c.disc(29, 4, 5, PURPLE)
    for (let i = 0; i < 4; i++) c.rect(29 + 3 * Math.cos(t * 2 + i * 1.6), 4 + 3 * Math.sin(t * 2 + i * 1.6), 2, 1, i % 2 === 0 ? PALE : BLUE)
    c.rect(27, 1, 2, 1, PAPER)
    c.rect(26, 10, 8, 2, WOOD)
  },
}

/** A book that floats, and turns its own pages. */
const PAGE = 1.8
const readAct: Play = {
  pose: t => ({ x: t % PAGE < 0.4 ? 0 : 1, right: 0 }),
  draw: (c, { t }) => {
    const y = Math.round(1 + Math.sin(t * 1.8))
    c.rect(22, y, 14, 9, RED)
    c.rect(23, y, 6, 8, PAPER)
    c.rect(30, y, 5, 8, PAPER)
    for (const row of [2, 4, 6]) {
      c.rect(24, y + row, 4, 1, GRAY)
      c.rect(31, y + row, 3, 1, row === 4 ? PURPLE : GRAY)
    }
    const p = (t % PAGE) / 0.4
    if (p < 1) c.rect(33 - Math.round(p * 8), y - 2, 2, 9, PALE)
  },
}

/** Seconds for one spell, and when in it the wand comes down. */
const SPELL = 1.6, CASTS = 0.6
/** What it turns into, over and over. It is never quite right. */
const FORMS = [
  ['..GG..', '.oooo.', 'ooyooo', 'oooyoo', '.oooo.'], // a pumpkin
  FROG,
  ['y.yy.y', 'yyyyyy', 'yryyby', 'yyyyyy'], // a crown
  ['..GG..', 'G.GG.G', 'GGGGGG', '..GG..', 'BBBBBB', '.BBBB.'], // a cactus
] as const
const edit: Play = {
  pose: t => ({ x: 1, right: track(t % SPELL, [0, 1], [CASTS - 0.15, 4], [CASTS, 1], [SPELL, 1]) }),
  draw: (c, { t, him: { hand } }) => {
    const [n, p] = [Math.floor(t / SPELL), t % SPELL]
    const form = FORMS[(n + (p > CASTS ? 1 : 0)) % FORMS.length] ?? FROG
    c.sprite(29, DECK - form.length, form, { ...INKS, o: '#e08a3c' })
    if (p > CASTS && p < CASTS + 0.15) c.disc(32, 8, 4, PURPLE)
    sparks(c, p - CASTS, 32, 7)
    wand(c, hand, p > CASTS - 0.2 && p < CASTS + 0.4)
  },
}

/** Something goes into the kettle, and then it goes off. */
const BREW = 4.4, DROPS = 0.7, BANG = 1.9
const BREWS = [GREEN, PURPLE, BLUE] as const
const command: Play = {
  pose: t => {
    const p = t % BREW
    return { x: 1, right: track(p, [0, 1], [DROPS - 0.2, 4], [DROPS, 2], [BANG, 0]), lean: p > BANG && p < BANG + 0.5 ? -2 : 0, squash: track(p, [BANG - 0.4, 0], [BANG - 0.1, 2], [BANG + 0.6, 2], [BANG + 0.9, 0]) }
  },
  eyes: t => (t % BREW > BANG - 0.3 && t % BREW < BANG + 0.7 ? 'shut' : t % BREW > BANG + 1 ? 'happy' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const [n, p] = [Math.floor(t / BREW), t % BREW]
    const color = BREWS[(n + (p > DROPS + 0.4 ? 1 : 0)) % 3] ?? GREEN
    kettle(c, p > DROPS && p < BANG ? t * 3 : t, color)
    if (p < DROPS) c.rect(x + 2, y - 2, 2, 2, RED)
    else if (p < DROPS + 0.35) c.rect(x + 6, y - 2 + (p - DROPS) * 20, 2, 2, RED)
    const since = p - BANG
    if (since > 0 && since < 1) for (const [dx, r] of [[0, 3], [-4, 2], [4, 2]] as const) c.disc(30 + dx * (0.6 + since), 2 - since * 9, since < 0.6 ? r : r - 1, color)
  },
}

/** The mirror always has an answer. */
const web: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 1.2) % 3 === 0 ? 2 : 0 }),
  eyes: t => (t % 4 > 2.8 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    c.rect(24, -4, 10, 16, GOLD)
    c.rect(22, -2, 14, 12, GOLD)
    c.rect(26, -2, 6, 12, BLUE)
    c.rect(24, 0, 10, 8, BLUE)
    if (t % 3.4 > 3.25) return
    for (const x of [26, 31]) c.rect(x, 1, 1, 2, INK)
    // It talks for a while, and then it listens
    c.rect(27, 5, 4, t % 4 < 2.8 && Math.floor(t * 6) % 2 === 0 ? 2 : 1, INK)
  },
}

/** The quill does the work, and he conducts. */
const reply: Play = {
  pose: t => ({ x: 1, right: 2 + 1.5 * Math.sin(t * 5), left: 1 - Math.sin(t * 5) }),
  draw: (c, { t }) => {
    c.rect(24, -1, 12, 11, SAND)
    c.rect(23, -2, 14, 1, WOOD)
    c.rect(23, 10, 14, 1, WOOD)
    const [x, y] = lines(c, t, [25, 1], [9, 7, 8], WOOD, 3)
    c.line(x, y, x + 2, y - 3, PAPER)
    c.line(x + 1, y, x + 3, y - 4, PAPER)
  },
}

/** All that he knows, in as few books as he can. */
const BOOKS = [RED, PAPER, BLUE, PAPER] as const
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    for (let i = 0; i < high; i++) c.rect(HIM - 2, DECK - high + i, 16, 1, BOOKS[i])
  },
}

/** The broom sweeps by itself. */
const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: Math.sin(s * 0.8) > 0 ? 1 : 0, right: 1 + Math.sin(s * 1.6) }),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s }) => {
    if (t > ASLEEP) return zzz(c, s)
    const x = 28 + 2 * Math.round(2 * Math.sin(s * 1.6))
    c.line(x + Math.round(Math.cos(s * 1.6)), -2, x, 7, WOOD)
    c.rect(x - 1, 7, 4, 2, RED)
    c.rect(x - 2, 9, 6, 3, GOLD)
  },
}

/** There is no magic left in his wand. */
const stuck: Play = {
  pose: t => ({ x: 1, right: 2 + (t % 2 < 0.8 ? 1.5 * Math.sin(t * 20) : 0) }),
  eyes: t => (t % 4 > 3 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    // It hangs
    c.rect(x + 2, y, 3, 1, WOOD)
    c.rect(x + 5, y + 1, 1, 3, WOOD)
    if (t % 2 > 0.8 && t % 2 < 1.4) c.rect(x + 5, Math.round(y + 4 + (t % 2 - 0.8) * 8), 1, 1, GRAY)
    if (t % 4 > 1.4 && t % 4 < 2) puffs(c, t, [x + 6, y - 1], 6, GRAY)
  },
}

// ---- The tower ----

const RABBIT = ['p..p', 'p..p', 'p..p', 'pppp', 'kppk', 'pppp']

export const wizard: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  bare: [],
  ducks: 20,
  from: -6,
  hat: POINTED,
  // Out of a puff of smoke
  arrives: {
    lasts: 2,
    pose: t => ({ up: t < 0.5 ? -24 : 0, squash: track(t, [0.5, 2], [1, 0]), left: t < 1.5 ? 3 : 0, right: t < 1.5 ? 3 : 0 }),
    eyes: t => (t > 0.9 ? 'happy' : 'shut'),
    draw: (c, { t }) => {
      if (t > 1.2) return
      const r = track(t, [0, 1], [0.4, 6], [1.2, 0])
      for (const [dx, dy, color] of [[-5, 2, PURPLE], [5, 3, PURPLE], [0, -3, PALE], [1, 5, PURPLE]] as const) c.disc(14 + dx, 5 + dy - t * 4, r * (color === PALE ? 0.6 : 0.8), color)
    },
  },
  // For so long that he gets a beard
  broods: {
    lasts: 5.4,
    pose: t => ({ x: 1, right: t < 4.4 ? 0 : 3 }),
    eyes: t => (t > 3 && t < 4.4 ? 'shut' : t >= 4.4 ? 'happy' : 'open'),
    draw: (c, { t }) => {
      const long = Math.round(track(t, [0.6, 0], [4, 7]))
      if (t < 4.4) for (let i = 0; i < long; i++) c.rect(HIM + 2 + Math.max(0, i - 3), 5 + i, 8 - 2 * Math.max(0, i - 3), 1, PAPER)
      else sparks(c, t - 4.4, 14, 8, PAPER)
    },
  },
  bored: [
    // Out of a hat, for once
    {
      lasts: 5.4,
      pose: t => ({ x: 1, right: [1, 1.5].some(at => t > at && t < at + 0.2) ? 0 : 2 }),
      eyes: t => (t > 2.2 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand } }) => {
        const up = Math.round(track(t, [1.9, 0], [2.2, 6], [3, 6], [3.2, 4], [3.4, 6], [4.8, 6], [5, 0]))
        c.sprite(28, 6 - up, RABBIT.slice(0, up), INKS)
        c.rect(24, 6, 12, 1, PURPLE)
        c.rect(26, 7, 8, 5, PURPLE)
        c.rect(26, 7, 8, 1, GOLD)
        wand(c, hand, t > 1 && t < 2)
        sparks(c, t - 1.7, 30, 4)
      },
    },
    visit(INKS.B ?? WOOD),
  ],
  // His kettle, on a low fire
  leftOn: (c, s) => {
    kettle(c, s, GREEN)
    puffs(c, s * 0.6, [31, 1], 7, MINT)
  },
  // It goes by owl
  sends: { rows: ['B....B..', 'BBBBBB..', '.kBBk...', '.BBBB...', '..pp....'], inks: INKS },
  prize: { rows: ['..ww..', '..pp..', '.pPPp.', '.PPPP.'], inks: INKS },
  // A pile of books with a candle on it. It throws sparks when commands keep failing.
  behind: (c, { storm, s }) => {
    c.rect(-6, 10, 10, 2, RED)
    c.rect(-4, 8, 8, 2, BLUE)
    c.rect(-6, 6, 8, 2, GREEN)
    c.rect(-4, 2, 2, 4, PAPER)
    c.rect(-4, -1 + (Math.floor(s * 5) % 7 === 0 ? 1 : 0), 2, 3, storm > 0 ? PURPLE : GOLD)
    for (let i = 0; i < storm * 2; i++) {
      const p = (s * 1.2 + i / 6) % 1
      c.rect(-3 + (i % 2 === 0 ? 1 : -1) * p * (6 + i * 2), -2 - 40 * p * (0.7 - p), 1, 1, i % 3 === 0 ? RED : GOLD)
    }
  },
  helper: apprentice,
  // His own tower
  goal: c => {
    c.rect(41, -8, 2, 2, PURPLE)
    c.rect(40, -6, 4, 2, PURPLE)
    c.rect(38, -4, 8, 4, PURPLE)
    c.rect(38, 0, 8, 12, STONE)
    c.rect(41, 2, 2, 3, GOLD)
    c.rect(40, 8, 4, 4, WOOD)
    c.rect(38, 5, 2, 1, LINE)
  },
}
