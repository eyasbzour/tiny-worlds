import { stowaway } from '../clawd'
import { BLUE, BROWN, GOLD, GRAY, GREEN, INK, LINE, PALE, PAPER, PURPLE, RED, RIM, SAND, STONE, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, bubble, cheers, DECK, HIM, INKS, jumps, lines, pileAt, rests, track, visit, writing } from './play'
import type { Bit, Moment, Play, World } from './play'

const FOG = '#55625d', GLASS = '#2c3a66', SKY = '#8cc3e6', DULL = '#6f7f88', SEA = '#24618a', FOAM = '#4f93b8', SLATE = '#33475c'
const LEFT_SIDE = -6
/** How far the ship leans, from -1 to 1. */
const roll = (s: number): number => Math.sin(s * 0.9)

// ---- What he does ----

const think: Play = {
  pose: (_, s) => ({ x: Math.sin(s * 0.9) > -0.6 ? 1 : 0 }),
  draw: (c, { t }) => bubble(c, t, 22, -8),
}

/** A chart on the wall, on which the route to the cross draws itself. */
const ROUTE = [[24, 2], [26, 1], [28, 1], [30, 3], [32, 1]] as const
const readAct: Play = {
  pose: t => ({ x: 1, right: Math.floor(t) % 3 === 0 ? 3 : 1 }),
  draw: (c, { t }) => {
    c.rect(22, -8, 14, 14, SAND)
    for (const y of [-8, 4]) c.rect(22, y, 14, 2, WOOD)
    c.rect(22, -6, 6, 2, GREEN)
    c.rect(22, -4, 4, 2, GREEN)
    ROUTE.forEach(([x, y], i) => t % 5 > 0.4 + i * 0.4 && c.rect(x, y, 1, 1, INK))
    if (t % 5 > 2.8) c.sprite(30, -4, ['r..r', '.rr.', '.rr.', 'r..r'], INKS)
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
/** The ship has a leak, and he nails it shut. */
const edit: Play = {
  pose: t => {
    const [n, p] = blowAt(t)
    const after = STICKS[n + 1] ?? 0
    return { right: track(p, [0, 1], [0.3, 2], [0.4, 2], [LANDS, after - 1], [0.7, after - 1], [0.85, 1]), x: 1 }
  },
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const [n, p] = blowAt(t)
    const sticks = STICKS[p < LANDS ? n : n + 1] ?? 0
    c.rect(22, DECK - 1, 12, 1, BLUE)
    for (let i = 0; i < 3; i++) {
      const u = (t * 1.5 + i / 3) % 1
      c.rect(30 + 2 * Math.round(2 * u), Math.round(DECK - 2 - 24 * u * (1 - u)), 1, 2, BLUE)
    }
    if (sticks > 0) c.rect(26, DECK - sticks, 2, sticks, LINE)
    c.rect(25, DECK - sticks - 1, 4, 1, PALE)
    if (p > LANDS && p < 0.72) c.sprite(x + 2, y - 1, FLAT, INKS)
    else if ((p > 0.42 && p <= LANDS) || (p >= 0.72 && p < 0.8)) c.sprite(x + 1, y - 5, HALF, INKS)
    else c.sprite(x - 1, y - 6, UP, INKS)
  },
}

/** Seconds from lighting one shot to the next, and when in that it goes off. */
const SHOT = 4, BOOM = 1.7
const CANNON = ['.gggggggll', 'ggggggggll', 'ggggggggll', '.gggwwggg.', '...wrrw...', '...wrrw...', '....ww....']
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
    c.sprite(22 - (since > 0 ? track(since, [0, 2], [0.4, 0]) : 0), 5, CANNON, { ...INKS, r: RIM })
    // The hull, and the port in it that he shoots through
    for (const [y, high] of [[-12, 16], [8, 4]] as const) {
      c.rect(30, y, 4, high, BROWN)
      for (let up = y; up < y + high; up += 4) c.rect(30, up, 4, 1, WOOD)
    }
    // The fuse, and what comes of it
    if (p < BOOM && p > 0.3) c.rect(23, 3 + (Math.floor(t * 8) % 2), 1, 1, GOLD)
    if (since > 0 && since < 0.12) c.disc(34, 6, 1, GOLD)
    if (since > 0.12 && since < 0.9) c.rect(34, 2 * Math.round((5 - since * 6) / 2), 2, since < 0.55 ? 4 : 2, PALE)
  },
}

/** He looks out of the porthole, where there is more to see than usual: a whale, a ship and a lighthouse. Seconds for each. */
const PASSES = 4
const OUTSIDE = [
  ['.pp..pp.', '.pp..pp.', '...pp...', '...pp...', '.ssss.ss', '.ssss.ss', 'ssssssss', 'ssssssss'],
  ['...pp...', '...pppp.', '...pppp.', '...pppp.', 'wwwwwwww', 'wwwwwwww', '.wwwwww.', '.wwwwww.'],
  ['..yyyy..', '..yyyy..', '..rrrr..', '..rrrr..', '..pppp..', '..pppp..', 'gggggggg', 'gggggggg'],
] as const
const web: Play = {
  pose: t => ({ x: -1, left: 3, lean: -2, right: Math.floor(t / PASSES) % OUTSIDE.length === 1 ? 2 + Math.sin(t * 5) : 0 }),
  eyes: t => (t % PASSES > 1 && t % PASSES < 3 ? 'happy' : 'open'),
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

const LANTERN = ['gggggg', 'gggggg', 'gyyyyg', 'gyppyg', 'gyppyg', 'gyyyyg', 'gggggg', 'gggggg']
/** He sways with the ship, and the lantern the other way. */
const idle = rests(s => ({ lean: 2 * Math.round(roll(s) * 0.8) }), (c, { t, s }) => {
  if (t > ASLEEP) return
  const x = 28 - 2 * Math.round(roll(s) * 1.4)
  for (const [at, y] of [[28, -12], [x, -10]] as const) c.rect(at, y, 2, 2, LINE)
  c.sprite(x - 2, -8, LANTERN, INKS)
})

/** There is fog outside, and he blows his horn. */
const HORN = ['.....yy', 'wyyyyyy', 'wyyyyyy', '.....yy']
const stuck: Play = {
  pose: t => ({ right: 1, x: 1, squash: t % 2.4 > 0.4 && t % 2.4 < 1.2 ? 1 : 0 }),
  eyes: t => (t % 2.4 > 0.4 && t % 2.4 < 1.2 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.sprite(x + 2, y - 2, HORN, INKS)
    if (t % 2.4 > 0.4 && t % 2.4 < 1.2) for (const dy of [-3, 0, 3]) c.rect(x + 11 + 2 * (Math.floor(t * 8) % 2), y + dy, 2, 1, GOLD)
  },
}

// ---- Now and then ----

/** Down a rope through the hatch, which is pulled up again. */
const arrives: Bit = {
  lasts: 2,
  pose: t => ({ up: 2 * Math.round(track(t, [0, 26], [0.8, 0]) / 2), right: track(t, [0.8, 5], [1.1, 0]), squash: track(t, [0.75, 0], [0.9, 2], [1.2, 0]), x: t < 0.9 ? 1 : 0 }),
  eyes: t => (t > 1.1 ? 'happy' : 'open'),
  draw: (c, { t }) => c.rect(22, -24, 2, Math.round(track(t, [1.1, 36], [1.9, 0])), RIM),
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
/** Some water always gets in. */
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
/** A rat has found the biscuits. */
const RAT = ['......s.s.', '..sssssss.', '.ssssssksp', 's.s.s.s...']
const rat: Bit = {
  lasts: 5,
  pose: t => ({ x: 1, up: t > 1 && t < 1.2 ? 2 : 0, right: t > 3 && t < 4 ? 3 + Math.sin(t * 9) : 0 }),
  eyes: t => (t > 3 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    c.rect(24, DECK - 2, 2, 2, RIM)
    const x = 2 * Math.round(track(t, [0.5, 36], [1.4, 26], [3.6, 26], [4.5, 36]) / 2)
    // It eats facing him, and hops a little as it does
    c.sprite(x, DECK - RAT.length - (t > 1.6 && t < 3.4 ? Math.floor(t * 6) % 2 : 0), RAT.map(row => [...row].reverse().join('')), { s: STONE, k: INK, p: PAPER })
  },
}

// ---- The ship ----

/** The porthole. Its edges are those of characters, and none of these has the glass, the rim and nothing in it at once, or it would be ragged. */
const PORT = [
  '....rrrrrrrr....', '...rrrrrrrrrr...', '..rroooooooorr..', '.rrroooooooorrr.',
  'rroooooooooooorr', 'rroooooooooooorr', 'rroooooooooooorr', 'rroooooooooooorr',
  'wwooooooooooooww', 'wwooooooooooooww', 'wwooooooooooooww', 'wwooooooooooooww',
  '.wwwoooooooowww.', '..wwooooooooww..', '...wwwwwwwwww...', '....wwwwwwww....',
]
/** Its top left dot, and where the horizon is. */
const [PORT_X, PORT_Y, HORIZON] = [-12, -12, -2]
/** After so many seconds of being done, land is near. */
const NEARS = 1.5
/** When the kraken looks in: before it comes for him, and while it has him. */
const looksIn = (t: number): boolean => (t > 0.3 && t < 2.4) || (t > 5.4 && t < 6.7)
const view = (c: Canvas, { act, age, s, storm, surprise }: Moment): void => {
  const isGlass = (x: number, y: number): boolean => PORT[y - PORT_Y]?.[x - PORT_X] === 'o'
  const inside = (x: number, y: number, color: string | undefined): void => { if (color !== undefined && isGlass(x, y)) c.dot(x, y, color) }
  const fill = (x: number, y: number, wide: number, high: number, color: string): void => { for (let i = 0; i < wide * high; i++) inside(x + (i % wide), y + Math.floor(i / wide), color) }
  c.sprite(PORT_X, PORT_Y, PORT, { r: RIM, w: WOOD })
  if (surprise !== undefined && looksIn(surprise)) {
    fill(PORT_X, PORT_Y, 16, 16, PURPLE)
    if (surprise % 1.7 < 0.15) return
    fill(-8, -8, 8, 8, PAPER)
    fill(surprise > 1.2 ? -4 : -8, -6, 4, 4, INK)
    return
  }
  if (act === 'stuck') {
    for (let y = 0; y < 16; y += 2) fill(PORT_X, PORT_Y + y, 16, 2, Math.floor(y / 2 + s * 0.7) % 2 === 0 ? FOG : DULL)
    return
  }
  // The sea leans as the ship rolls, and more so in a storm
  const tilt = roll(s) * (0.18 + storm * 0.08)
  for (let x = PORT_X; x < PORT_X + 16; x++) for (let y = PORT_Y; y < PORT_Y + 16; y++) {
    const level = HORIZON + (x + 4.5) * tilt + Math.sin(x * 0.9 + s * 2) * (0.4 + storm * 0.4)
    inside(x, y, y < level ? (storm > 0 ? DULL : SKY) : y < level + 1 ? FOAM : SEA)
  }
  if (act === 'web') {
    const at = 2 - 2 * Math.round(((age % PASSES) / PASSES) * 11)
    OUTSIDE[Math.floor(age / PASSES) % OUTSIDE.length]?.forEach((row, j) => [...row].forEach((one, i) => inside(at + i, j - 8, one === 's' ? SLATE : INKS[one])))
  } else if (act === 'done' && age < NEARS) {
    fill(-6, -4, 4, 2, GREEN)
    fill(-8, -2, 8, 2, SAND)
  } else if (act === 'done' || act === 'idle') {
    // Land: a small island with one palm
    fill(-8, -8, 8, 2, GREEN)
    for (const x of [-10, -2]) fill(x, -6, 4, 2, GREEN)
    fill(-6, -6, 2, 4, WOOD)
    fill(-10, -2, 10, 2, SAND)
  }
  // Rain when commands keep failing
  for (let i = 0; i < storm * 3; i++) inside(-10 + ((i * 5) % 12), -10 + Math.floor(((s * 1.6 + i * 0.37) % 1) * 12), BLUE)
}

export const ship: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.4), idle, stuck },
  bare: ['think', 'done', 'idle'],
  ducks: 16,
  from: LEFT_SIDE,
  arrives,
  broods,
  bored: [visit(PAPER), mop, rat],
  // An hourglass, which turns over when it has run out
  leftOn: (c, s) => {
    const [high, low] = [3 - Math.floor((s % 8) / 2), Math.floor((s % 8) / 2)]
    for (const y of [0, 10]) c.rect(24, y, 10, 2, WOOD)
    c.rect(26, 2, 6, 3, PALE)
    c.rect(28, 5, 2, 2, PALE)
    c.rect(26, 7, 6, 3, PALE)
    c.rect(26, 5 - high, 6, high, GOLD)
    c.rect(26, 10 - low, 6, low, GOLD)
    if (s % 8 < 7.5) c.rect(28, 5, 1, 5, GOLD)
  },
  // A message in a bottle, and a fish in return
  sends: { rows: ['GGGGGG..', 'GppppGww', 'GGGGGG..'], inks: { G: GREEN, p: PAPER, w: WOOD }, isLow: true },
  prize: { rows: ['.bbb.b', 'bkbbbb', '.bbb.b'], inks: { b: BLUE, k: INK } },
  wide: 6,
  behind: view,
  helper: stowaway,
}
