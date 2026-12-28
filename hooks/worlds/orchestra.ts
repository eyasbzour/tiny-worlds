import { drummer, TOP_HAT } from '../clawd'
import { BLUE, BROWN, DARK, GOLD, GRAY, INK, LINE, PALE, PAPER, RED, RIM, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, HIM, INKS, jumps, pileAt, track, zzz } from './play'
import type { Play, World } from './play'

const NOTE = ['.nn.', '.n.n', '.n..', 'nn..', 'nn..']
const COLORS = [GOLD, BLUE, RED] as const
const note = (c: Canvas, x: number, y: number, color: string): void => c.sprite(2 * Math.round(x / 2), Math.round(y), NOTE, { n: color })
/** Notes that rise from a spot, one after another, and sway. */
const music = (c: Canvas, t: number, x: number, y: number, many = 2): void => {
  for (let i = 0; i < many; i++) {
    const p = (t * 0.6 + i / many) % 1
    if (p < 0.85) note(c, x + 2 * Math.sin(p * 6 + i * 2), y - 14 * p, COLORS[(Math.floor(t * 0.6 + i / many) + i) % 3] ?? GOLD)
  }
}
const baton = (c: Canvas, [x, y]: readonly [number, number]): void => c.line(x + 1, y, x + 6, y - 4, PAPER)

// ---- What he does ----

/** A metronome. He nods along. */
const think: Play = {
  pose: t => ({ x: Math.sin(t * 4) > 0 ? 1 : 0, squash: Math.abs(Math.sin(t * 4)) > 0.9 ? 1 : 0 }),
  draw: (c, { t }) => {
    for (let i = 0; i < 12; i++) c.rect(28 - Math.floor(i / 4), i, 4 + 2 * Math.floor(i / 4), 1, WOOD)
    c.rect(26, 9, 8, 1, GOLD)
    const at = Math.sin(t * 4) * 0.7
    c.line(30, 8, 30 + 11 * Math.sin(at), 8 - 11 * Math.cos(at), PAPER)
    c.rect(29 + 7 * Math.sin(at), 7 - 7 * Math.cos(at), 2, 2, RED)
  },
}

/** Seconds for a page of the score. */
const PAGE = 2.4
const readAct: Play = {
  pose: t => ({ x: 1, right: 1 + 2 * Math.abs(Math.sin(t * 2.6)) }),
  draw: (c, { t, him: { hand } }) => {
    const [page, into] = [Math.floor(t / PAGE), t % PAGE]
    c.rect(29, 9, 2, 3, GRAY)
    c.rect(24, 8, 12, 1, GRAY)
    c.rect(24, -4, 12, 12, PAPER)
    // Two large notes to a page, as anything finer smears, and the one he is at in red
    for (const i of [0, 1]) note(c, 25 + i * 5, (page + i) % 2 === 0 ? -2 : 1, into > 0.4 && Math.floor(into / (PAGE / 2)) === i ? RED : INK)
    if (into < 0.3) c.rect(34 - Math.round(into * 30), -5, 2, 12, PALE)
    baton(c, hand)
  },
}

/** At the piano. */
const edit: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 7) % 2 === 0 ? 0 : -1, left: Math.floor(t * 7) % 3 === 0 ? 1 : 0, lean: Math.floor(t * 1.2) % 3 === 0 ? 2 : 0 }),
  draw: (c, { t }) => {
    c.rect(26, 0, 10, 12, BROWN)
    c.rect(26, 0, 10, 1, RIM)
    c.rect(22, 7, 14, 2, PAPER)
    c.rect(22, 9, 14, 1, BROWN)
    c.rect(23, 10, 2, 2, BROWN)
    // The key that is down moves about
    c.rect(22 + ((Math.floor(t * 7) * 5) % 12), 7, 2, 2, GRAY)
    for (const x of [24, 28, 32]) c.rect(x, 7, 1, 1, INK)
    music(c, t, 30, -5)
  },
}

/** Seconds from one stroke of the gong to the next, and when it lands. */
const GONG = 3.2, HITS = 0.9
const command: Play = {
  pose: t => ({ x: 1, right: track(t % GONG, [0, 0], [0.6, 3], [HITS - 0.1, 3], [HITS, 0], [2, 0]), lean: track(t % GONG, [0.3, 0], [0.6, -2], [HITS - 0.1, -2], [HITS, 2], [1.4, 0]) }),
  eyes: t => (t % GONG > HITS && t % GONG < HITS + 0.8 ? 'shut' : t % GONG > HITS + 0.9 && t % GONG < HITS + 1.8 ? 'happy' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const since = t % GONG - HITS
    const shakes = since > 0 && since < 1.2 ? Math.round(Math.sin(since * 40) * (1.2 - since)) : 0
    c.rect(25, -4, 11, 1, RED)
    for (const at of [25, 35]) c.rect(at, -4, 1, 16, RED)
    c.disc(30 + shakes, 4, 4, GOLD)
    c.disc(30 + shakes, 4, 1, RIM)
    if (since > 0 && since < 0.6) for (const [dx, dy] of [[-6, -6], [0, -10], [6, -6]] as const) c.rect(30 + dx * (1 + since), 4 + dy * (1 + since), 2, 1, PAPER)
    c.rect(x + 1, y, 3, 1, WOOD)
    c.rect(x + 3, y - 1, 2, 3, PAPER)
  },
}

/** Whatever is on, from far away, on the gramophone. */
const web: Play = {
  pose: t => ({ x: 1, left: 1 + Math.sin(t * 4), right: 1 - Math.sin(t * 4), lean: Math.sin(t * 2) > 0.5 ? 2 : 0 }),
  eyes: t => (t % 4 > 1.6 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    c.sprite(26, -4, ['yyyy....', 'yyyyyy..', 'yyyyyyy.', '..yyyyyy', '....yyyy', '......yy', '......yy', '......yy'], INKS)
    c.rect(24, 7, 12, 5, WOOD)
    c.rect(24, 5, 10, 2, DARK)
    c.rect(24 + ((Math.floor(t * 8) * 2) % 10), 5, 2, 1, RED)
    c.rect(33, 4, 1, 2, PALE)
    music(c, t, 24, -6)
  },
}

/** A new tune, note by note. */
const WRITES = 0.7, NOTES = 6
const reply: Play = {
  pose: t => ({ x: 1, right: 2 + (Math.floor(t / WRITES) % 2) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const n = Math.floor(t / WRITES) % (NOTES + 3)
    c.rect(22, -2, 14, 13, PAPER)
    for (let i = 0; i < Math.min(n, NOTES); i++) note(c, 23 + (i % 3) * 4, i < 3 ? -1 : 5, INK)
    c.line(x + 1, y, x + 3, y - 2, RED)
  },
}

/** An accordion, and every jump plays it. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    for (let i = 0; i < high; i++) c.rect(HIM, DECK - high + i, 12, 1, i % 2 === 0 ? RED : PAPER)
    for (const x of [HIM - 2, HIM + 12]) c.rect(x, DECK - high, 2, high, GOLD)
  },
  draw: (c, { t }) => pileAt(t) < 3 && music(c, t, 26, 4, 1),
}

/** A triangle. Ting. */
const TING = 2.2
const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: 1, right: s % TING < 0.15 ? 2 : 1 }),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s, him: { hand: [x, y] } }) => {
    if (t > ASLEEP) return zzz(c, s)
    c.rect(28, -2, 1, 3, LINE)
    c.line(28, 1, 25, 7, PALE)
    c.line(28, 1, 32, 7, PALE)
    c.rect(25, 7, 7, 1, PALE)
    c.rect(x + 2, y, 3, 1, RIM)
    if (s % TING < 0.5) for (const [dx, dy] of [[-5, -1], [6, -1], [0, 7]] as const) c.rect(28 + dx * (1 + (s % TING)), 4 + dy * (1 + (s % TING)), 1, 1, GOLD)
  },
}

/** Is this thing on? */
const stuck: Play = {
  pose: t => ({ x: 1, right: t % 2.4 < 0.9 && Math.floor(t * 7) % 2 === 0 ? 3 : 2, lean: t % 2.4 > 1.2 && t % 2.4 < 2 ? 2 : 0 }),
  eyes: t => (t % 4.8 > 4 ? 'shut' : 'open'),
  draw: (c, { t }) => {
    c.rect(26, 0, 4, 4, GRAY)
    c.rect(26, 0, 4, 1, PALE)
    c.rect(27, 4, 2, 7, LINE)
    c.rect(24, 11, 8, 1, LINE)
    // Its plug, which isn't in
    c.line(29, 10, 33, 10, DARK)
    c.rect(33, 9, 2, 2, t % 1.2 < 0.6 ? RED : DARK)
  },
}

// ---- The stage ----

const HARP = ['yyyyyy....', 'yl.l.yyyy.', 'yl.l.l..yy', 'yl.l.l..yy', '.y.l.l..yy', '.yl.l.l.yy', '.yl.l.l.yy', '..y.l.l.yy', '..yl.l..yy', '...y.l..yy', '...yl...yy', '....y...yy', '....yyyyyy', '...yyyyyyy']
const VEIL = 11

export const orchestra: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  bare: [],
  ducks: 20,
  from: -6,
  hat: TOP_HAT,
  // The curtain goes up, or rather to either side
  arrives: {
    lasts: 2.6,
    pose: t => ({ squash: track(t, [1.7, 0], [2, 3], [2.4, 0]), left: t > 1 && t < 1.7 ? 3 : 0, right: t > 1 && t < 1.7 ? 3 : 0 }),
    eyes: t => (t > 1.7 ? 'happy' : 'open'),
    draw: (c, { t }) => {
      const wide = 2 * Math.round((VEIL * (1 - track(t, [0.5, 0], [1.4, 1]))) / 2)
      for (const [side, x] of [[1, 3], [-1, 25]] as const) for (let i = 0; i < wide; i++) c.rect(x + side * i, -8, 1, DECK + 8, Math.floor(i / 2) % 2 === 0 ? RED : '#9c2430')
      if (t < 1.8) c.rect(2, -10, 24, 2, GOLD)
    },
  },
  // Faster and faster, until he has nothing left to do it with
  broods: {
    lasts: 5.6,
    pose: t => (t < 3.8 ? { x: Math.sin(t * t * 1.4), left: 2 + 2 * Math.sin(t * t * 1.4), right: 2 - 2 * Math.sin(t * t * 1.4) } : { x: 1, right: t < 4.2 ? 4 : 0 }),
    eyes: t => (t > 2.4 && t < 3.8 ? 'shut' : 'open'),
    draw: (c, { t, him: { hand } }) => {
      if (t < 3.8) {
        baton(c, hand)
        music(c, t, 26, 4)
        return
      }
      const p = t - 3.8
      const at = p * 14
      const [x, y] = [24 + 8 * p, 2 - 34 * p + 34 * p * p]
      c.line(x - 2 * Math.cos(at), y - 2 * Math.sin(at), x + 2 * Math.cos(at), y + 2 * Math.sin(at), PAPER)
    },
  },
  bored: [
    // Maracas
    {
      lasts: 5,
      pose: t => ({ left: 2 + 2 * Math.sin(t * 11), right: 2 - 2 * Math.sin(t * 11), lean: Math.sin(t * 2.8) > 0 ? 2 : 0, x: Math.sin(t * 2.8) > 0 ? 1 : -1 }),
      eyes: t => (t > 1 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand: [x] } }) => {
        for (const [at, up, color] of [[x + 1, 2 - 2 * Math.sin(t * 11), RED], [x - 16, 2 + 2 * Math.sin(t * 11), BLUE]] as const) {
          c.rect(at + 1, 6 - up, 1, 2, WOOD)
          c.rect(at, 3 - up, 3, 3, color)
        }
      },
    },
    // A wrong note, which buzzes about like a fly
    {
      lasts: 5.4,
      pose: t => ({ x: t < 3.2 ? Math.cos(t * 3.4) : 1, right: t > 3 && t < 3.3 ? 4 : t < 3.6 && t > 3 ? 0 : 1 }),
      eyes: t => (t > 3.5 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand } }) => {
        baton(c, hand)
        if (t < 3.3) return note(c, 17 + 11 * Math.cos(t * 3.4), -7 + 5 * Math.sin(t * 6.1), RED)
        const p = t - 3.3
        if (p < 0.5) for (const [vx, vy] of [[-10, -10], [10, -10], [-12, 4], [12, 4]] as const) c.rect(28 + vx * p, -4 + vy * p, 1, 1, RED)
      },
    },
  ],
  // A music box
  leftOn: (c, s) => {
    c.rect(24, 6, 10, 6, WOOD)
    c.rect(24, 6, 10, 1, GOLD)
    c.rect(26, 8, 6, 2, GOLD)
    for (let i = 0; i < 3; i++) c.rect(26 + ((i * 2 + Math.floor(s * 4)) % 6), 8 + (i % 2), 1, 1, BROWN)
    const at = s * 4
    c.rect(34, 9, 1, 1, LINE)
    c.rect(35, 9 + Math.round(1.5 * Math.sin(at)), 1, 2, RED)
    music(c, s * 0.7, 28, 0, 1)
  },
  // Their part
  sends: { rows: ['pppppppp', 'plllkklp', 'pkklkklp', 'pkkllllp', 'pppppppp'], inks: INKS },
  prize: { rows: NOTE, inks: { n: GOLD } },
  // A harp. Wrong notes drop out of it when commands keep failing.
  behind: (c, { storm, s }) => {
    c.sprite(-6, DECK - HARP.length, HARP, INKS)
    for (let i = 0; i < storm; i++) {
      const p = (s * 0.7 + i / 3) % 1
      note(c, [-12, 22, 32][i] ?? 22, -20 + 30 * p, RED)
    }
  },
  helper: drummer,
  // Flowers
  goal: c => {
    for (const [x, y, color] of [[37, 0, RED], [41, -2, GOLD], [45, 0, RED], [39, 3, PAPER], [43, 3, BLUE]] as const) {
      c.rect(x, y, 2, 3, color)
      c.rect(x - 1, y + 1, 4, 1, color)
    }
    c.sprite(36, 6, ['GGGGGGGGGGGG', '.LLLLLLLLLL.', '..LLLLLLLL..', '...rrrrrr...', '..LLLLLLLL..', '..LLLLLLLL..'], INKS)
  },
}
