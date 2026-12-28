import { FEDORA, sleuth } from '../clawd'
import { BLUE, BROWN, DARK, GOLD, GRAY, INK, LINE, PALE, PAPER, RED, RIM, SAND, WOOD } from '../draw'

import { ASLEEP, cheers, DECK, HIM, INKS, jumps, lines, pileAt, track, zzz } from './play'
import type { Play, World } from './play'

// ---- What he does ----

/** A board with what he knows, and a red string from one thing to the next. */
const PINS = [[25, 0], [31, 1], [26, 5], [33, 6]] as const
const think: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 1.4) % 3 === 0 ? 3 : 1 }),
  draw: (c, { t }) => {
    c.rect(22, -2, 14, 11, WOOD)
    PINS.forEach(([x, y], i) => c.rect(x - 1, y, 3, 2, i % 2 === 0 ? PAPER : PALE))
    const n = Math.floor((t % 5) / 0.8)
    PINS.forEach(([x, y], i) => {
      const next = PINS[i + 1]
      if (next !== undefined && i < n) c.line(x, y, next[0], next[1], RED)
    })
  },
}

/** Footprints, one after another. */
const PRINTS = [24, 28, 32] as const
const readAct: Play = {
  pose: t => ({ x: 1, right: -2, lean: 2 * Math.floor(t % 3.6 / 1.2) > 2 ? 2 : 0, squash: 1 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const n = Math.floor((t % 3.6) / 1.2)
    PRINTS.forEach((at, i) => i !== n && c.rect(at, 10 + (i % 2), 3, 1, LINE))
    const at = (PRINTS[n] ?? 24) + 2
    c.line(x + 2, y, at - 2, 7, WOOD)
    c.disc(at, 8, 3, GOLD)
    c.disc(at, 8, 2, PAPER)
    c.rect(at - 1, 7, 3, 2, DARK)
  },
}

/** A safe. Seconds until he has it open, and until the next. */
const CRACKS = 3, SAFE = 5
const edit: Play = {
  pose: t => ({ x: 1, right: t % SAFE < CRACKS ? 1 + Math.sin(t * 4) : track(t % SAFE, [CRACKS, 1], [CRACKS + 0.3, 3], [SAFE - 0.3, 3], [SAFE, 1]) }),
  eyes: t => (t % SAFE > CRACKS + 0.2 && t % SAFE < SAFE - 0.3 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    c.rect(24, 0, 12, 12, GRAY)
    if (t % SAFE < CRACKS) {
      c.rect(25, 1, 10, 9, LINE)
      c.disc(30, 5, 3, DARK)
      const at = 3 * Math.sin(t * 2)
      c.line(30, 5, 30 + 2 * Math.cos(at), 5 + 2 * Math.sin(at), PAPER)
    } else {
      c.rect(26, 1, 9, 9, INK)
      c.rect(27, 7, 7, 3, GOLD)
      c.rect(29, 5, 3, 2, GOLD)
      if (Math.floor(t * 5) % 2 === 0) c.rect(32, 6, 1, 1, PAPER)
    }
  },
}

/** His dog goes and gets it. Seconds from one time to the next, when it runs, and when it is back. */
const FETCH = 5, RUNS = 0.8, BACK = 3
const DOG = [['.....Bw.', 'w....wkw', '.wwwwwww', '.wwwww..', '.w...w..'], ['.....Bw.', '.w...wkw', '.wwwwwww', '.wwwww..', '..w.w...']] as const
const mirrored = (rows: readonly string[]): readonly string[] => rows.map(row => [...row].reverse().join(''))
const command: Play = {
  pose: t => ({ x: 1, right: track(t % FETCH, [0, 0], [RUNS - 0.2, 3], [RUNS + 0.6, 3], [RUNS + 1, 0]) }),
  eyes: t => (t % FETCH > BACK + 0.2 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const p = t % FETCH
    const x = 2 * Math.round(track(p, [RUNS, 24], [RUNS + 0.8, 40], [BACK - 0.8, 40], [BACK, 24]) / 2)
    const isRunning = (p > RUNS && p < RUNS + 0.8) || (p > BACK - 0.8 && p < BACK)
    const rows = DOG[(isRunning && Math.floor(t * 10) % 2 === 0) || (!isRunning && Math.floor(t * 5) % 2 === 0) ? 1 : 0]
    const isBack = p > RUNS + 0.9
    c.sprite(x, DECK - 5, isBack ? mirrored(rows) : rows, INKS)
    // With a bone, or whatever that is
    if (isBack) c.rect(x - 2, DECK - 3, 4, 1, PAPER)
  },
}

/** Seconds for a page of the paper. */
const PAGE = 2
const web: Play = {
  pose: t => ({ x: t % PAGE < 0.3 ? 0 : 1, right: track(t % PAGE, [0, 3], [0.3, 1]) }),
  draw: (c, { t }) => {
    const n = Math.floor(t / PAGE)
    const p = t % PAGE
    c.rect(22, -1, 14, 11, PAPER)
    c.rect(28, -1, 1, 11, LINE)
    c.rect(23, 0, 5, 2, DARK)
    c.rect(n % 2 === 0 ? 30 : 23, 3, 4, 4, [BLUE, RIM, RED][n % 3])
    for (const y of [3, 5, 7]) c.rect(n % 2 === 0 ? 23 : 30, y, 4, 1, GRAY)
    // The page that he turns
    if (p < 0.3) c.rect(28 - Math.round((p / 0.3) * 6), -2, 3, 11, PALE)
  },
}

/** Types it all out. */
const reply: Play = {
  pose: t => ({ x: 1, right: -1 + 2 * (Math.floor(t * 8) % 2), left: Math.floor(t * 8 + 1) % 2 }),
  draw: (c, { t }) => {
    c.rect(26, -3, 8, 9, PAPER)
    lines(c, t, [27, -2], [6, 4, 5], GRAY)
    c.rect(24, 5, 12, 2, GRAY)
    c.rect(22, 7, 14, 5, DARK)
    for (let i = 0; i < 5; i++) c.rect(24 + i * 2, 8 + (Math.floor(t * 8) % 5 === i ? 1 : 0), 1, 2, PALE)
  },
}

/** Far too many files. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    for (let i = 0; i < high; i++) c.rect(HIM - 2, DECK - high + i, 16, 1, i % 2 === 0 ? SAND : BROWN)
  },
}

const BUBBLES = { small: ['....', '.LL.', '.LL.'], big: ['.LL.', 'L..L', 'L..L', '.LL.'] } as const
/** He only blows bubbles with it. */
const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: Math.sin(s * 0.5) > 0 ? 1 : 0 }),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s }) => {
    if (t > ASLEEP) return zzz(c, s)
    c.rect(20, 7, 4, 1, BROWN)
    c.rect(24, 5, 3, 3, BROWN)
    for (let i = 0; i < 2; i++) {
      const p = (s * 0.3 + i / 2) % 1
      if (p < 0.9) c.sprite(24 + 2 * Math.round(Math.sin(p * 7 + i * 2)), Math.round(1 - 18 * p), p < 0.2 ? BUBBLES.small : BUBBLES.big, INKS)
    }
  },
}

/** Someone has cut the line. */
const stuck: Play = {
  pose: t => ({ x: 1, right: 3, lean: t % 3 > 2.4 ? 2 * (Math.floor(t * 8) % 2) : 0 }),
  eyes: t => (t % 3 > 2.4 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(x + 1, y - 3, 2, 7, RED)
    c.rect(x + 3, y - 3, 2, 2, RED)
    c.rect(x + 3, y + 2, 2, 2, RED)
    // What is left of the cord
    for (let i = 0; i < 5; i++) c.rect(x + 2 + Math.round(Math.sin(t * 3) * i * 0.4), y + 4 + i, 1, 1, LINE)
    c.rect(28, 6, 8, 6, RED)
    c.rect(30, 8, 4, 2, PAPER)
    c.rect(29, 5, 6, 1, DARK)
    c.rect(27, 10, 1, 1, LINE)
  },
}

// ---- The street ----

/** Seconds for one throw of the coin. */
const TOSS = 1.4

export const detective: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  bare: [],
  ducks: 16,
  from: -6,
  hat: FEDORA,
  // Nobody notices a box
  arrives: {
    lasts: 3.4,
    pose: t => ({ lean: 2 * Math.round(track(t, [0, 30], [0.8, 16], [1.2, 16], [2, 0]) / 2) }),
    eyes: t => (t > 2.6 ? 'happy' : 'open'),
    draw: (c, { t, him: { hand: [x] } }) => {
      const y = Math.round(track(t, [2.3, -4], [2.9, -40]))
      c.rect(x - 14, y, 16, 16, RIM)
      c.rect(x - 7, y, 2, 16, WOOD)
      // Two holes to look through
      for (const at of [x - 11, x - 4]) c.rect(at, y + 6, 3, 2, INK)
    },
  },
  // Up and down, up and down
  broods: {
    lasts: 5.6,
    pose: t => ({ lean: 6 - 6 * Math.cos((t * Math.PI * 2) / 2.8), up: Math.floor(t * 5) % 2, x: Math.sin((t * Math.PI * 2) / 2.8) > 0 ? 1 : -1, left: -1, right: -1 }),
    draw: (c, { t, him: { hand: [x], top } }) => {
      for (let i = 0; i < Math.min(3, Math.floor(t / 1.2)); i++) c.letter(x - 11 + i * 4, top - 3, '?', LINE)
    },
  },
  bored: [
    {
      lasts: TOSS * 3.5,
      pose: t => ({ x: 1, right: t % TOSS < 0.15 ? 3 : 0 }),
      eyes: t => (t > TOSS * 3 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand: [x, y] } }) => {
        const p = Math.min(1, (t % TOSS) / 1.1)
        const isFlat = Math.floor(t * 12) % 2 === 0 && p < 1
        c.rect(x + 2, Math.round(y - 2 - 56 * p * (1 - p)) + (isFlat ? 1 : 0), 2, isFlat ? 1 : 2, GOLD)
      },
    },
    // A yo-yo
    {
      lasts: 5,
      pose: t => ({ x: 1, right: 3 + Math.sin(t * 5) }),
      eyes: t => (t > 3.8 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand: [x, y] } }) => {
        const long = Math.round(2 - 2 * Math.cos(t * 5))
        c.rect(x + 3, y + 1, 1, long, PALE)
        c.rect(x + 2, y + 1 + long, 4, 3, RED)
        c.rect(x + 3 + (Math.floor(t * 10) % 2), y + 2 + long, 1, 1, PAPER)
      },
    },
  ],
  // A tape recorder
  leftOn: (c, s) => {
    c.rect(24, 4, 12, 8, GRAY)
    for (const x of [27, 32]) {
      c.disc(x, 7, 2, PAPER)
      c.line(x, 7, x + 2 * Math.cos(s * 3), 7 + 2 * Math.sin(s * 3), INK)
    }
    c.rect(29, 10, 2, 1, s % 1 < 0.6 ? RED : DARK)
  },
  sends: { rows: ['.ll.....', 'SSSS....', 'SSSSSSSS', 'SSrrrrSS', 'SSSSSSSS'], inks: INKS },
  prize: { rows: ['yyy...', 'y.yyyy', 'yyy.yy'], inks: INKS },
  // A street lamp. Questions come up around it when commands keep failing.
  behind: (c, { storm, s }) => {
    c.rect(-2, -4, 2, 16, GRAY)
    c.rect(-4, 10, 6, 2, GRAY)
    c.rect(-6, -10, 10, 2, GRAY)
    c.rect(-4, -8, 6, 4, storm > 1 && Math.floor(s * 7) % 5 === 0 ? RIM : GOLD)
    for (let i = 0; i < storm * 2; i++) c.letter([-10, 4, -14, 24, 30, 12][i] ?? 0, 4 - 20 * ((s * 0.5 + i * 0.37) % 1), '?', LINE)
  },
  helper: sleuth,
  // The diamond is back
  goal: c => {
    c.sprite(38, 0, ['..pbbb..', '.pbbbbb.', 'bbpbbbbb', '.bbbbbb.', '..bbbb..', '...bb...'], INKS)
    c.rect(36, 6, 12, 2, RED)
    c.rect(38, 8, 8, 4, LINE)
  },
}
