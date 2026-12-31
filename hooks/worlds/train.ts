import { CAP, passenger } from '../clawd'
import { BLUE, BROWN, CLAY, GOLD, GRAY, GREEN, INK, LINE, PALE, PAPER, RED, RIM, SOOT, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, HIM, INKS, jumps, pileAt, puffs, rests, strides, track } from './play'
import type { Moment, Play, World } from './play'

const NIGHT = '#2c3a66', HILLS = '#24504a'

// ---- What he does ----

/** Are they late? */
const think: Play = {
  pose: t => ({ x: 1, right: 2, up: t % 2 < 0.2 ? 2 : 0 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(x + 5, y - 6, 2, 1, GOLD)
    c.disc(x + 6, y - 1, 4, GOLD)
    c.disc(x + 6, y - 1, 3, PAPER)
    const at = Math.floor(t * 2) * 0.5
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
    for (const x of [24, 32]) c.rect(x, -11, 2, 4, GRAY)
  },
}

/** Seconds from one hole in a ticket to the next, when in that he makes it, and how many a ticket gets. */
const PUNCH = 1.4, BITES = 0.7, HOLES = 3
const edit: Play = {
  pose: t => ({ x: 1, right: track(t % PUNCH, [0, 3], [BITES, 1], [BITES + 0.2, 1], [PUNCH, 3]) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const [n, p] = [Math.floor(t / PUNCH) % (HOLES + 1), t % PUNCH]
    // The last one goes up and away, and the next one comes
    const isNew = n === HOLES
    const top = 4 - (isNew ? Math.round(track(p, [0, 0], [0.4, 14])) : 0)
    if (!isNew || p < 0.4) {
      c.rect(24, top, 12, 8, GOLD)
      c.rect(34, top, 2, 8, RED)
      for (let i = 0; i < HOLES; i++) if (i < n || isNew || (i === n && p > BITES)) c.rect(24 + i * 4, top + 1, 2, 2, INK)
    }
    if (isNew) return
    // The punch, which shuts on it
    const isShut = p > BITES && p < BITES + 0.2
    c.rect(x + 2, y - (isShut ? 0 : 1), 4, 1, LINE)
    c.rect(x + 2, y + (isShut ? 1 : 2), 4, 1, LINE)
    c.rect(x + 2, y, 1, 2, LINE)
    if (p > BITES) c.rect(25 + n * 4, 12 - Math.round(6 * (1 - (p - BITES) / (PUNCH - BITES))), 1, 1, GOLD)
  },
}

/** The two sides of his signal: a hand for stop, and a triangle for go. It goes up and down by whole characters, or its edge would be ragged. */
const STOP = [
  '..oooooooo..', '.oooooooooo.', '.ooopopopoo.', 'oooopopopooo',
  'oopopopopooo', 'oopopopopooo', 'oopppppppooo', 'oopppppppooo',
  'oooopppppooo', '.ooopppppoo.', '.oooooooooo.', '..oooooooo..',
]
const GO = [
  '..oooooooo..', '.oooooooooo.', '.oooppooooo.', 'ooooppoooooo',
  'ooooppppoooo', 'ooooppppppoo', 'ooooppppppoo', 'ooooppppoooo',
  'ooooppoooooo', '.oooppooooo.', '.oooooooooo.', '..oooooooo..',
]
/** Seconds from one departure to the next, and when he blows his whistle. */
const LEAVES = 5.4, BLOWS = 1.6, STOPS = 3.4
const command: Play = {
  pose: t => ({ x: 1, right: track(t % LEAVES, [0.4, -1], [1.1, 3], [STOPS + 0.4, 3], [STOPS + 1.1, -1]) }),
  eyes: t => (t % LEAVES > BLOWS && t % LEAVES < STOPS ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const p = t % LEAVES
    // The signal, and his hand around its handle, which shows above and below that
    const grip = 2 * Math.round(y / 2)
    const top = grip > 5 ? -8 : -12
    c.rect(24, top + 12, 2, grip + 4 - top - 12, WOOD)
    c.rect(x + 2, grip, 24 - x, 2, CLAY)
    const isGo = p > 1.1 && p < STOPS + 0.4
    c.sprite(20, top, isGo ? GO : STOP, { o: PAPER, p: isGo ? GREEN : RED })
    if (p < BLOWS || p > STOPS) return
    // The whistle and its sound each fill half a character, or they would smear
    c.rect(20, 6, 4, 2, GOLD)
    const far = 2 * (Math.floor((p - BLOWS) * 2.5) % 2)
    for (const [y, long] of [[2, 2], [6, 4], [10, 2]] as const) c.rect(26 + far, y, long, 2, GOLD)
  },
}

/** He looks out of the window, where there is more to see than usual. */
const web: Play = {
  pose: s => ({ x: -1, left: 3, lean: -2, right: Math.floor(s / PASSES) % OUTSIDE.length === 2 ? 2 + Math.sin(s * 5) : 0 }),
  eyes: s => (Math.floor(s / PASSES) % OUTSIDE.length === 2 ? 'happy' : 'open'),
}

/** By telegraph: dots and dashes, on a strip that gets longer. */
const DASHES = [1, 3, 1, 1, 3, 3, 1, 3] as const
const reply: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 3) % 3 === 0 ? -2 : -1 }),
  draw: (c, { t }) => {
    c.rect(22, 9, 14, 1, WOOD)
    for (const at of [23, 34]) c.rect(at, 10, 1, 2, WOOD)
    c.rect(22, 8, 6, 1, WOOD)
    c.rect(23, Math.floor(t * 3) % 3 === 0 ? 7 : 6, 4, 1, GOLD)
    c.rect(29, 3, 6, 6, GRAY)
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

/** His suitcase, which has to shut. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    c.rect(HIM - 2, DECK - high, 16, high, BROWN)
    c.rect(HIM - 2, DECK - high, 16, 1, RIM)
    for (const x of [HIM, HIM + 10]) c.rect(x, DECK - Math.max(1, high - 2), 2, 1, GOLD)
  },
}

/** He holds on to a strap, which swings a little. */
const swings = (s: number): number => 2 * Math.round(Math.sin(s * 1.1) * 0.8)
const idle = rests(s => ({ x: 1, right: 7, lean: swings(s) }), (c, { t, s }) => {
  if (t > ASLEEP) return
  const x = 20 + swings(s)
  for (let i = 0; i < 8; i++) c.rect(i < 4 ? 20 : x, -12 + i, 2, 1, LINE)
  c.sprite(x - 2, -4, ['llllll', 'll..ll', 'll..ll', 'llllll'], INKS)
})

/** The signal is red, and it stays red. */
const stuck: Play = {
  pose: t => ({ x: 1, up: t % 1.6 < 0.2 ? 2 : 0, left: -1, right: -1 }),
  eyes: t => (t % 4 > 3.2 ? 'shut' : 'open'),
  draw: (c, { t }) => {
    c.rect(26, 0, 2, 12, GRAY)
    c.rect(24, -12, 6, 12, SOOT)
    c.rect(26, -10, 2, 2, t % 1.4 < 1 ? RED : INK)
    c.rect(26, -4, 2, 2, INK)
  },
}

// ---- The train ----

const isMoving = ({ act }: Moment): boolean => act !== 'done' && act !== 'idle' && act !== 'stuck'
/** What goes by outside, and seconds for each. */
const PASSES = 3
const OUTSIDE = [
  ['...GG...', '..GGGG..', '.GGGGGG.', '.GGGGGG.', '...ww...', '...ww...', '...ww...'], // a tree
  ['...rr...', '..rrrr..', '.rrrrrr.', 'rrrrrrrr', '.pppppp.', '.pyppyp.', '.pppppp.'], // a house
  ['........', 'p.p.....', 'ppp.....', 'pppppppp', '..pppppp', '..p.p..p', '..p.p..p'], // a cow
  ['...l....', '.lllll..', '...l....', '...l....', '...l....', '...l....', '...l....'], // a pole
] as const
/** The glass, and how high the ground outside is. */
const PANE = { x: -10, y: -10, wide: 14, high: 10 } as const, GROUND = -2
const view = (c: Canvas, { act, age, s, storm }: Moment, isMoving: boolean): void => {
  const { x, y, wide, high } = PANE
  c.rect(x - 2, y - 2, wide + 4, high + 4, WOOD)
  c.rect(x, y, wide, high, NIGHT)
  c.rect(x + 2, y + 2, 2, 2, PAPER)
  const inside = (at: number, up: number, color: string): void => { if (at >= x && at < x + wide) c.dot(at, up, color) }
  // Hills, which go by slowly
  const far = isMoving ? s * 1.8 : 0
  for (let i = 0; i < wide; i++) {
    const hill = Math.round(1 + Math.sin((i + far) * 0.35))
    c.rect(x + i, GROUND - hill, 1, y + high - GROUND + hill, HILLS)
  }
  // Up close there is mostly a pole now and then
  const t = act === 'web' ? age : s
  const thing = act === 'web' ? OUTSIDE[Math.floor(t / PASSES) % OUTSIDE.length] : OUTSIDE[3]
  const at = x + wide - 2 * Math.round((((t % PASSES) / PASSES) * (wide + 8)) / 2)
  if (isMoving) thing?.forEach((row, j) => [...row].forEach((one, i) => INKS[one] !== undefined && inside(at + i, y + 2 + j, INKS[one])))
  // Rain when commands keep failing
  for (let i = 0; i < storm * 3; i++) {
    const p = (s * 1.6 + i * 0.37) % 1
    inside(x + ((i * 5) % wide), y + Math.floor(p * (high - 1)), BLUE)
  }
  c.rect(x - 4, y + high + 2, wide + 8, 1, RIM)
}
const COW = ['p......p', 'pppppppp', 'pkppppkp', 'pppppppp', '.rrrrrr.', '.rkrrkr.']

export const train: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.4), idle, stuck },
  bare: [],
  ducks: 16,
  from: -6,
  wide: 8,
  hat: CAP,
  // He nearly misses it
  arrives: {
    lasts: 4,
    pose: t => ({ lean: 2 * Math.round(track(t, [0, -46], [2.5, -18], [3.2, 0]) / 2), up: t < 2.5 ? strides(t) : track(t, [2.5, 0], [2.85, 7], [3.2, 0]), squash: track(t, [3.2, 0], [3.3, 2], [3.6, 0]), left: t < 3.2 ? 2 : 0, right: t < 3.2 ? 3 : 0, x: 1 }),
    eyes: t => (t > 3.3 ? 'happy' : 'open'),
  },
  // He counts the passengers, and has to start again
  broods: {
    lasts: 6,
    pose: t => ({ x: t % 3 < 2.2 ? -1 : 1, left: Math.floor(t * 1.4) % 2 === 0 ? 3 : 1, right: t % 3 > 2.2 ? 3 : 0 }),
    eyes: t => (t % 3 > 2.5 ? 'shut' : 'open'),
    draw: (c, { t, him: { top } }) => c.letter(HIM + 5, top - 3, t % 3 < 2.2 ? `${1 + Math.floor((t % 3) / 0.72)}` : '?', LINE),
  },
  bored: [
    // Tea, which won't keep still
    {
      lasts: 6,
      pose: t => ({ x: 1, right: t > 3.6 && t < 4.8 ? 3 : 1 + (Math.floor(t * 4) % 2) }),
      eyes: t => (t > 3.6 && t < 5.4 ? 'happy' : 'open'),
      draw: (c, { t, s, him: { hand: [x, y] } }) => {
        c.rect(x + 2, y - 2, 4, 3, PAPER)
        c.rect(x + 6, y - 1, 1, 1, PAPER)
        if (t < 3.6 && Math.floor(t * 4) % 3 === 0) c.rect(x + 7, y - 4, 1, 1, RIM)
        puffs(c, s * 0.7, [x + 4, y - 5], 6)
      },
    },
    // Someone without a ticket
    {
      lasts: 5.5,
      pose: t => ({ x: t > 1 ? 1 : 0, up: t > 1 && t < 1.2 ? 2 : 0, right: t > 3 && t < 4.4 ? 1 + Math.sin(t * 8) : 0 }),
      eyes: t => (t > 3 ? 'happy' : 'open'),
      draw: (c, { t }) => {
        const y = Math.round(track(t, [0.5, 12], [1.1, 2], [4.6, 2], [5.1, 12]))
        c.sprite(23, y, COW, { ...INKS, r: RIM })
        if (Math.floor(t * 4) % 2 === 0) c.rect(26, y + 5, 2, 1, WOOD)
        // The seat it is behind
        c.rect(22, 8, 10, 4, RED)
        c.rect(22, 8, 10, 1, WOOD)
      },
    },
  ],
  // The kettle is on
  leftOn: (c, s) => {
    c.rect(25, 10, 6, 2, GRAY)
    c.rect(24, 5, 8, 5, RED)
    c.rect(22, 6, 2, 1, RED)
    c.rect(27, 4, 2, 1, GOLD)
    puffs(c, s, [22, 2], 7)
  },
  // A ticket
  sends: { rows: ['yyyyyyyy', 'yykyyyky', 'yykyyyyy', 'yyyyyyyy'], inks: INKS },
  prize: { rows: ['GGGGGw', 'GGGGGw', 'GGGGGw', '.....w'], inks: INKS },
  behind: (c, moment) => view(c, moment, isMoving(moment)),
  helper: passenger,
  // The clock on the platform
  goal: c => {
    c.rect(41, 1, 2, 11, GRAY)
    c.rect(39, 11, 6, 1, GRAY)
    c.disc(42, -4, 5, GRAY)
    c.disc(42, -4, 4, PAPER)
    c.line(42, -4, 42, -7, INK)
    c.line(42, -4, 44, -4, INK)
  },
}
