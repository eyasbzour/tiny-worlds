import { CAP, passenger } from '../clawd'
import { BLUE, DARK, GOLD, GRAY, GREEN, INK, LINE, PALE, PAPER, RED, RIM, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, HIM, INKS, jumps, pileAt, puffs, track, WATER, zzz } from './play'
import type { Moment, Play, World } from './play'

/** The top of the chimney. */
const CHIMNEY = [32, 2] as const
const NIGHT = '#2c3a66'

// ---- What he does ----

/** Are they late? */
const think: Play = {
  pose: t => ({ x: 1, right: 2, up: t % 1.2 < 0.12 ? 1 : 0 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(x + 5, y - 6, 2, 1, GOLD)
    c.disc(x + 6, y - 1, 4, GOLD)
    c.disc(x + 6, y - 1, 3, PAPER)
    const at = Math.floor(t * 4) * 0.5
    c.line(x + 6, y - 1, x + 6 + 2 * Math.cos(at), y - 1 + 2 * Math.sin(at), RED)
    c.rect(x + 6, y - 3, 1, 3, INK)
  },
}

/** The board with all the trains, which changes line by line. */
const readAct: Play = {
  pose: t => ({ x: 1, right: Math.floor(t) % 3 === 0 ? 2 : 0 }),
  draw: (c, { t }) => {
    c.rect(22, -7, 14, 9, GRAY)
    c.rect(23, -6, 12, 7, INK)
    for (let i = 0; i < 3; i++) {
      const n = Math.floor(t * 0.9 - i * 0.25 + 3)
      const isTurning = (t * 0.9 - i * 0.25 + 3) % 1 < 0.2
      c.rect(24, -5 + i * 2, isTurning ? 1 : 3 + ((n * 2 + i) % 4), 1, GOLD)
      c.rect(32, -5 + i * 2, 2, 1, isTurning ? GRAY : n % 3 === i ? RED : PALE)
    }
    c.rect(28, 2, 2, 8, GRAY)
  },
}

/** Seconds for one shovel of coal. */
const SHOVEL = 1.3
const edit: Play = {
  pose: t => ({ x: 1, right: track(t % SHOVEL, [0, -2], [0.4, 1], [0.6, 1], [SHOVEL, -2]), lean: t % SHOVEL > 0.35 && t % SHOVEL < 0.7 ? 2 : 0 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % SHOVEL
    const isHot = p > 0.55 && p < 1
    // The fire
    c.rect(28, 3, 8, 7, GRAY)
    c.rect(29, 5, 5, 5, isHot ? GOLD : RED)
    c.rect(30 + (Math.floor(t * 7) % 2), 7, 2, 3, isHot ? RED : GOLD)
    c.line(x, y + 1, x + 4, y, WOOD)
    c.rect(x + 4, y - 1, 3, 2, LINE)
    if (p < 0.5) c.rect(x + 4, y - 2, 3, 1, DARK)
    if (isHot) for (const dx of [0, 3]) c.rect(28 + dx, 2 - Math.round((p - 0.55) * 8), 1, 1, GOLD)
  },
}

/** Seconds from one whistle to the next, and when he pulls. */
const WHISTLE = 3, PULLS = 0.7, STOPS = 1.8
const command: Play = {
  pose: t => ({ x: 1, right: track(t % WHISTLE, [0, 4], [PULLS, 4], [PULLS + 0.15, 1], [STOPS, 1], [STOPS + 0.2, 4]), squash: track(t % WHISTLE, [PULLS, 0], [PULLS + 0.15, 1], [STOPS, 1], [STOPS + 0.2, 0]) }),
  eyes: t => (t % WHISTLE > PULLS && t % WHISTLE < STOPS ? 'happy' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % WHISTLE
    // The cord
    c.rect(x + 1, -14, 1, y + 14, LINE)
    c.rect(x, y - 1, 3, 1, RED)
    if (p < PULLS || p > STOPS + 0.3) return
    const [left, top] = CHIMNEY
    const n = Math.floor(t * 10) % 2
    c.rect(left, top - 6, 2, 6, PAPER)
    for (const [dx, dy, r] of [[-3, -8, 2], [3, -10, 2], [0, -12, 3]] as const) c.disc(left + dx + n, top + dy, r, PAPER)
  },
}

/** What goes by outside. Seconds for each. */
const PASSES = 1.8
const OUTSIDE = [
  ['...GG...', '..GGGG..', '.GGGGGG.', '...ww...'], // a tree
  ['..rrrr..', '.rrrrrr.', '.pyppyp.', '.pppppp.'], // a house
  ['p.p.....', 'ppppppp.', '.kppkpp.', '.p.p.p..'], // a cow
  ['....l...', '..lllll.', '....l...', '....l...'], // a pole
] as const
const web: Play = {
  pose: t => ({ x: t % PASSES < 0.9 ? 1 : 0 }),
  eyes: t => (Math.floor(t / PASSES) % 4 === 2 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    c.rect(22, -7, 14, 13, WOOD)
    c.rect(23, -6, 12, 11, NIGHT)
    c.rect(32, -5, 2, 2, PAPER)
    c.rect(23, 4, 12, 1, GREEN)
    const x = 36 - Math.round(((t % PASSES) / PASSES) * 22)
    const rows = OUTSIDE[Math.floor(t / PASSES) % OUTSIDE.length] ?? []
    rows.forEach((row, j) => [...row].forEach((one, i) => INKS[one] !== undefined && x + i >= 23 && x + i < 35 && c.dot(x + i, j, INKS[one])))
  },
}

/** By telegraph: dots and dashes, on a strip that gets longer. */
const DASHES = [1, 3, 1, 1, 3, 3, 1, 3] as const
const reply: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 5) % 3 === 0 ? -2 : -1 }),
  draw: (c, { t }) => {
    c.rect(22, 8, 6, 2, WOOD)
    c.rect(23, Math.floor(t * 5) % 3 === 0 ? 7 : 6, 4, 1, GOLD)
    c.rect(29, 3, 6, 7, GRAY)
    // It comes out at the top, and moves on with every sign
    c.rect(24, 0, 12, 3, PAPER)
    let x = 34 + ((t * 4) % 4)
    for (let i = Math.floor(t); x > 24; i++) {
      const long = DASHES[Math.abs(i) % DASHES.length] ?? 1
      x -= long + 1
      if (x >= 24) c.rect(x, 1, Math.min(long, 36 - x), 1, INK)
    }
  },
}

/** The post, which has to fit in. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    c.rect(HIM - 2, DECK - high, 16, high, RIM)
    c.rect(HIM + 4, DECK - high, 4, Math.min(2, high), PAPER)
    c.rect(HIM + 5, DECK - high, 2, 1, RED)
  },
}

/** Tea. */
const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: 1, right: s % 6 > 4 && s % 6 < 5.2 ? 2 : 0 }),
  eyes: (t: number) => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s, him: { hand: [x, y] } }) => {
    if (t > ASLEEP) return zzz(c, s)
    c.rect(x + 2, y - 2, 4, 3, PAPER)
    c.rect(x + 6, y - 1, 1, 1, PAPER)
    puffs(c, s * 0.7, [x + 4, y - 5], 6)
  },
}

/** The signal is red, and it stays red. */
const stuck: Play = {
  pose: t => ({ x: 1, up: t % 0.8 < 0.12 ? 1 : 0, left: -1, right: -1 }),
  eyes: t => (t % 4 > 3.2 ? 'shut' : 'open'),
  draw: (c, { t }) => {
    c.rect(26, 0, 2, 10, GRAY)
    c.rect(24, -8, 6, 8, INK)
    c.rect(24, -8, 6, 1, GRAY)
    c.rect(24, -1, 6, 1, GRAY)
    c.rect(26, -6, 2, 2, t % 1.4 < 1 ? RED : DARK)
    c.rect(26, -3, 2, 1, '#22402f')
  },
}

// ---- The train ----

const isMoving = ({ act }: Moment): boolean => act !== 'done' && act !== 'idle' && act !== 'stuck'
const engine = (c: Canvas, moment: Moment): void => {
  const [x, y] = CHIMNEY
  c.rect(x, y + 1, 2, 8, DARK)
  c.rect(x - 1, y, 4, 2, GRAY)
  c.rect(-4, 10, 38, 1, GOLD)
  c.rect(-4, 11, 38, 4, GREEN)
  // The boiler with its lamp, and what clears the rails
  c.rect(28, 8, 6, 3, GREEN)
  c.rect(28, 8, 1, 7, GOLD)
  c.rect(34, 9, 2, 3, GOLD)
  c.rect(34, 12, 1, 6, RED)
  c.rect(35, 14, 1, 4, RED)
  c.rect(-4, 15, 38, 1, RED)
  const at = isMoving(moment) ? Math.floor(moment.s * 8) % 4 : 0
  for (const wheel of [0, 10, 20, 28]) {
    c.rect(wheel, WATER - 4, 4, 4, GRAY)
    // A spoke that goes round
    c.rect(wheel + ([1, 2, 2, 1][at] ?? 1), WATER - 4 + ([0, 1, 2, 3][at] ?? 0), 1, 1, PAPER)
  }
}
const RING_OF_SMOKE = ['.pppp.', 'pp..pp', 'pp..pp', '.pppp.'], HEART = ['pp..pp', 'pppppp', '.pppp.', '..pp..'], STAR = ['..pp..', 'pppppp', '.pppp.', 'pp..pp']
const COW = ['p......p', 'pppppppp', 'pkppppkp', 'pppppppp', '.rrrrrr.', '.rkrrkr.']

export const train: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.4), idle, stuck },
  bare: [],
  ducks: 16,
  from: -4,
  hat: CAP,
  // He nearly misses it
  arrives: {
    lasts: 3,
    pose: t => ({ lean: 2 * Math.round(track(t, [0, -46], [1.7, -18], [2.3, 0]) / 2), up: t < 1.7 ? -4 + (Math.floor(t * 9) % 2) : track(t, [1.7, -3], [2, 7], [2.3, 0]), squash: track(t, [2.3, 0], [2.4, 2], [2.7, 0]), left: t < 2.3 ? 2 : 0, right: t < 2.3 ? 3 : 0, x: 1 }),
    eyes: t => (t > 2.4 ? 'happy' : 'open'),
  },
  // He counts the wagons, and has to start again
  broods: {
    lasts: 6,
    pose: t => ({ x: t % 3 < 2.2 ? -1 : 1, left: Math.floor(t * 1.4) % 2 === 0 ? 3 : 1, right: t % 3 > 2.2 ? 3 : 0 }),
    eyes: t => (t % 3 > 2.5 ? 'shut' : 'open'),
    draw: (c, { t, him: { top } }) => c.letter(HIM + 5, top - 3, t % 3 < 2.2 ? `${1 + Math.floor((t % 3) / 0.72)}` : '?', LINE),
  },
  bored: [
    // The things that can be done with smoke
    {
      lasts: 6,
      pose: t => ({ x: 1, right: t % 2 < 0.3 ? 3 : 1 }),
      eyes: t => (t > 4.4 ? 'happy' : 'open'),
      draw: (c, { t }) => {
        const p = t % 2
        c.sprite(30, Math.round(CHIMNEY[1] - 3 - p * 8), [RING_OF_SMOKE, STAR, HEART][Math.floor(t / 2)] ?? HEART, INKS)
      },
    },
    // Someone without a ticket
    {
      lasts: 5.5,
      pose: t => ({ x: t > 1 ? 1 : 0, up: t > 1 && t < 1.2 ? 2 : 0, right: t > 3 && t < 4.4 ? 1 + Math.sin(t * 8) : 0 }),
      eyes: t => (t > 3 ? 'happy' : 'open'),
      draw: (c, { t }) => {
        const y = Math.round(track(t, [0.5, 14], [1.1, 4], [4.6, 4], [5.1, 14]))
        c.sprite(23, y, COW, { ...INKS, r: RIM })
        if (Math.floor(t * 4) % 2 === 0) c.rect(26, y + 5, 2, 1, WOOD)
      },
    },
  ],
  // The kettle is on
  leftOn: (c, s) => {
    c.rect(24, 5, 6, 5, RED)
    c.rect(22, 6, 2, 1, RED)
    c.rect(26, 4, 2, 1, GOLD)
    puffs(c, s, [22, 2], 7)
  },
  // A ticket
  sends: { rows: ['yyyyyyyy', 'yykyyyky', 'yykyyyyy', 'yyyyyyyy'], inks: INKS },
  prize: { rows: ['GGGGGw', 'GGGGGw', 'GGGGGw', '.....w'], inks: INKS },
  behind: (c, moment) => {
    c.rect(-4, 9, 36, 3, DARK)
    if (isMoving(moment)) puffs(c, moment.s, [CHIMNEY[0], CHIMNEY[1] - 3], 10)
  },
  front: engine,
  helper: passenger,
  // The station, with its clock
  goal: c => {
    c.rect(37, 0, 11, 2, RED)
    c.rect(39, 2, 8, 14, RIM)
    c.disc(43, 5, 2, PAPER)
    c.line(43, 5, 43, 4, INK)
    c.rect(41, 10, 4, 6, BLUE)
    c.rect(36, 16, 12, 2, GRAY)
  },
  // Sparks at the wheels when commands keep failing
  line: (c, { storm, s }) => {
    for (let i = 0; i < storm * 2; i++) {
      const p = (s * 2 + i / 6) % 1
      c.rect(([-1, 9, 19, 27, 9, 19][i] ?? 0) - 6 * p, 16 - 14 * p * (1 - p), 1, 1, i % 2 === 0 ? GOLD : RIM)
    }
  },
}
