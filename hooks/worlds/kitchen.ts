import { cook, TOQUE } from '../clawd'
import { BROWN, GOLD, GRAY, GREEN, INK, LINE, PALE, PAPER, RED, RIM, SAND, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { ASLEEP, cheers, DECK, ease, HIM, INKS, jumps, lines, pileAt, puffs, track, writing, zzz } from './play'
import type { Play, World } from './play'

const CARROT = '#e08a3c'
const FOOD = { ...INKS, o: CARROT }
const pot = (c: Canvas): void => {
  c.rect(26, 5, 10, 7, GRAY)
  c.rect(24, 6, 2, 1, GRAY)
  c.rect(26, 5, 10, 1, PALE)
}

// ---- What he does ----

/** Something is missing in the soup. Seconds for one spoonful. */
const TASTES = 3
const think: Play = {
  pose: t => ({ x: t % TASTES < 1.4 ? 1 : 0, right: track(t % TASTES, [0, -1], [0.6, -1], [1.2, 2], [2.2, 2], [2.8, -1]) }),
  eyes: t => (t % TASTES > 1.3 && t % TASTES < 2.1 ? 'shut' : 'open'),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    pot(c)
    puffs(c, t, [32, 2], 8)
    c.line(x + 1, y, x + 5, y - 2, RIM)
    if (t % TASTES < 1.5) c.rect(x + 5, y - 3, 2, 1, RED)
  },
}

const readAct: Play = {
  pose: t => ({ x: 1, right: 2 - (Math.floor(t * 0.8) % 3) }),
  draw: (c, { t }) => {
    c.rect(23, -1, 13, 11, RED)
    c.rect(24, 0, 11, 9, PAPER)
    // A cake, and how to make it
    c.rect(25, 3, 4, 2, RIM)
    c.rect(25, 2, 4, 1, RED)
    for (const [i, y] of [1, 3, 5, 7].entries()) c.rect(i < 3 ? 30 : 25, y, i < 3 ? 4 : 9, 1, Math.floor(t * 0.8) % 4 === i ? INK : LINE)
    c.rect(28, 10, 4, 2, WOOD)
  },
}

/** Seconds for one cut, and how many it takes for a carrot. */
const CUT = 0.45, CUTS = 6
const edit: Play = {
  pose: t => ({ x: 1, right: Math.floor(t / CUT) % (CUTS + 1) < CUTS ? track(t % CUT, [0, -1], [0.2, 1], [0.36, -2], [CUT, -1]) : 1 }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    const n = Math.floor(t / CUT) % (CUTS + 1)
    c.rect(22, 11, 14, 1, WOOD)
    // What is left of it goes to him, bit by bit, and the slices stay
    const left = Math.max(0, 8 - n * 1.5)
    c.rect(26, 8, left, 3, CARROT)
    if (left > 6) c.rect(26 + left, 7, 2, 3, GREEN)
    for (let i = 0; i < n; i++) c.rect(34 - (i % 3) * 2, 10 - Math.floor(i / 3) * 2, 1, 1, CARROT)
    c.rect(x + 2, y - 2, 2, 1, WOOD)
    c.rect(x + 4, y - 2, 6, 3, PALE)
  },
}

/** Pancakes. Seconds for one, and when it leaves the pan. Every third comes down somewhere else. */
const FLIP = 2.4, TOSS = 0.8, FALLS = 1.8
const command: Play = {
  pose: t => ({ x: 1, right: track(t % FLIP, [0.4, 0], [TOSS - 0.1, -1], [TOSS, 3], [TOSS + 0.4, 1], [FALLS, 1], [FALLS + 0.1, 0]) }),
  eyes: t => (Math.floor(t / FLIP) % 3 === 2 && t % FLIP > FALLS ? 'shut' : t % FLIP > FALLS ? 'happy' : 'open'),
  draw: (c, { t, him: { hand: [x, y], top } }) => {
    const p = t % FLIP
    const isLost = Math.floor(t / FLIP) % 3 === 2
    c.rect(x + 2, y, 3, 1, WOOD)
    c.rect(x + 5, y, 9, 2, GRAY)
    if (p < TOSS) return c.rect(x + 6, y - 1, 7, 1, RIM)
    const q = Math.min(1, (p - TOSS) / (FALLS - TOSS))
    const [to, down] = isLost ? [HIM + 2, top - 1] : [x + 6, y - 1]
    const isUpright = q < 1 && Math.floor(t * 9) % 2 === 0
    c.rect(2 * Math.round((x + 6 + (to - x - 6) * q) / 2) + (isUpright ? 2 : 0), Math.round(y - 1 + (down - y + 1) * q - 60 * q * (1 - q)), isUpright ? 3 : 7, isUpright ? 3 : 1, RIM)
  },
}

/** Whatever comes by. Seconds from one dish to the next. */
const NEXT = 1.5
const DISHES = [
  ['..rrrr..', 'pppppppp', '.pppppp.'], // sushi
  ['...rr...', '.pppppp.', '.BBBBBB.', '.pppppp.'], // cake
  ['.yyyyyy.', '.GGrrGG.', '.BBBBBB.', '.yyyyyy.'], // a burger
  ['..o..o..', '.rrrrrr.', 'rrrrrrrr', '.pppppp.'], // soup
] as const
const web: Play = {
  pose: t => ({ x: t % NEXT < 0.8 ? 1 : 0, right: 0 }),
  eyes: t => (Math.floor(t / NEXT) % 3 === 2 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    for (const i of [0, 1]) {
      const rows = DISHES[(Math.floor(t / NEXT) + i) % DISHES.length] ?? []
      const x = 2 * Math.round((24 + (i - (t % NEXT) / NEXT) * 14) / 2)
      // They come out of the wall on the right, and go back into it on his side
      rows.forEach((row, j) => [...row].forEach((one, k) => x + k >= 22 && x + k < 36 && FOOD[one as keyof typeof FOOD] !== undefined && c.dot(x + k, 7 - rows.length + j, FOOD[one as keyof typeof FOOD])))
    }
    c.rect(22, 7, 14, 2, GRAY)
    for (let i = 0; i < 4; i++) c.rect(22 + ((i * 4 + 14 - (Math.floor(t * 9) % 4)) % 14), 8, 1, 1, INK)
    for (const x of [24, 32]) c.rect(x, 9, 2, 3, LINE)
  },
}

/** In icing, on a cake. */
const reply: Play = {
  pose: writing,
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.rect(24, 0, 12, 9, PAPER)
    lines(c, t, [26, 1], [8, 5, 7], RED)
    c.rect(24, 7, 12, 3, RIM)
    c.rect(22, 10, 14, 2, GRAY)
    c.rect(x + 2, y - 1, 2, 2, RED)
  },
}

/** Dough, which gets wider with every jump. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    const more = 2 * (4 - Math.min(4, high))
    c.rect(HIM - 2 - more, DECK - high, 16 + 2 * more, high, SAND)
  },
}

const idle: Play = {
  pose: (t, s) => (t > ASLEEP ? { squash: 2, left: -1, right: -1 } : { x: 1, right: 1 + 0.6 * Math.sin(s * 2.4) }),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, { t, s, him: { hand: [x, y] } }) => {
    pot(c)
    puffs(c, s * 0.7, [32, 2], 8)
    if (t > ASLEEP) return zzz(c, s)
    c.line(x + 2, y - 1, 29 + 2 * Math.round(1.4 * Math.sin(s * 2.4)), 4, RIM)
  },
}

/** The stove clicks, and that is all it does. */
const stuck: Play = {
  pose: t => ({ x: 1, right: Math.floor(t * 4) % 4 === 0 ? 0 : -1 }),
  eyes: t => (t % 4 > 3.2 ? 'shut' : 'open'),
  draw: (c, { t }) => {
    c.rect(24, 5, 12, 7, PALE)
    c.rect(26, 8, 8, 3, INK)
    c.rect(24, 6, 1, 1, RED)
    c.rect(26, 4, 8, 1, GRAY)
    if (Math.floor(t * 4) % 4 === 0) for (const x of [28, 31]) c.rect(x, 2, 1, 1, GOLD)
  },
}

// ---- The kitchen ----

const PLATES = 6

export const kitchen: World = {
  plays: { think, read: readAct, edit, command, web, reply, compact, done: cheers(0.9), idle, stuck },
  bare: [],
  ducks: 20,
  from: -6,
  hat: TOQUE,
  // In a hurry, with far too many plates
  arrives: {
    lasts: 3,
    pose: t => ({ lean: 2 * Math.round(track(t, [0, 30], [1.4, -2], [1.8, 0]) / 2), right: 3, left: 3, up: t < 1.2 ? Math.floor(t * 9) % 2 : 0, x: -1 }),
    eyes: t => (t > 1.2 && t < 2 ? 'shut' : t > 2.3 ? 'happy' : 'open'),
    draw: (c, { t, him: { hand: [x, y] } }) => {
      const gone = Math.round(24 * ease(t, 2.3, 2.9))
      const sways = t < 2 ? Math.sin(t * 7) : 0
      for (let i = 0; i < PLATES; i++) c.rect(x + 1 + Math.round(sways * i * 0.5), y - 1 - i * 2 + gone, 8, 1, i % 2 === 0 ? PAPER : LINE)
    },
  },
  // One chili more, and then one too many
  broods: {
    lasts: 5.4,
    pose: t => ({ x: 1, right: t < 2 ? 1 + 1.5 * Math.sin(t * 6) : t < 4 ? 3 : 0, left: t > 2.2 && t < 4 ? 3 : 0, up: t > 2.2 && t < 4 ? Math.floor(t * 10) % 2 : 0 }),
    eyes: t => (t > 2.2 && t < 4 ? 'wink' : t >= 4 ? 'shut' : 'open'),
    draw: (c, { t, him: { hand: [x, y], eye: [, eye] } }) => {
      if (t < 2) {
        c.rect(x + 2, y - 2, 2, 1, GREEN)
        c.rect(x + 3, y - 1, 2, 2, RED)
      } else if (t > 2.3 && t < 4) {
        const long = 6 + 2 * (Math.floor(t * 9) % 3)
        c.rect(22, eye + 3, long, 3, RED)
        c.rect(22, eye + 4, long + 2, 1, GOLD)
      } else if (t >= 4) puffs(c, t, [24, eye + 2], 8, PAPER)
    },
  },
  bored: [
    // Pizza dough, round and round on one hand
    {
      lasts: 5.5,
      pose: t => ({ x: 1, right: 3, up: Math.max(0, Math.sin(t * 3)) > 0.9 ? 1 : 0 }),
      eyes: t => (t > 3.6 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand: [x, y] } }) => {
        const up = Math.round(6 * Math.max(0, Math.sin(t * 3)))
        const wide = 5 + Math.min(4, Math.floor(t))
        const tilt = Math.floor(t * 8) % 2
        c.rect(x + 1 - Math.floor(wide / 2) + 1, y - 2 - up - tilt, wide, 1, SAND)
        c.rect(x + 1 - Math.floor(wide / 2) + 2, y - 3 - up + tilt, Math.max(1, wide - 2), 1, PAPER)
      },
    },
    // One pea, which won't stay on the spoon
    {
      lasts: 5,
      pose: t => ({ x: t < 3 ? Math.sin(t * 5) : 1, right: 2 + Math.sin(t * 5) * 0.8, lean: t > 3 && t < 3.4 ? 2 : 0 }),
      eyes: t => (t > 3.6 ? 'shut' : 'open'),
      draw: (c, { t, him: { hand: [x, y] } }) => {
        c.rect(x + 2, y, 5, 1, RIM)
        c.rect(x + 7, y, 4, 1, LINE)
        if (t < 3) c.rect(x + 8 + Math.round(Math.sin(t * 5)), y - 2, 2, 2, GREEN)
        else {
          const p = t - 3
          c.rect(2 * Math.round((x + 11 + p * 5) / 2), Math.round(y - 2 + (p < 0.4 ? p * 20 : 8 - Math.abs(Math.sin((p - 0.4) * 5)) * 4 * Math.max(0, 1.4 - p))), 2, 2, GREEN)
        }
      },
    },
  ],
  // Something in the oven
  leftOn: (c, s) => {
    c.rect(24, 0, 12, 12, PALE)
    c.rect(26, 3, 8, 7, Math.floor(s * 3) % 4 === 0 ? RIM : GOLD)
    const high = 2 + Math.round(1 + Math.sin(s * 0.8))
    c.rect(28, 9 - high, 4, high, BROWN)
    c.rect(33, 1, 2, 1, s % 1 < 0.5 ? RED : GRAY)
  },
  // An order
  sends: { rows: ['pppppp', 'pllllp', 'pppppp', 'plllpp', 'pppppp'], inks: INKS },
  prize: { rows: ['..rr..', '.pppp.', 'pppppp', '.BBBB.'], inks: INKS },
  // The fridge. Plates come down when commands keep failing.
  behind: (c, { storm, s }) => {
    c.rect(-6, -4, 10, 16, PALE)
    c.rect(-6, 1, 10, 1, GRAY)
    for (const y of [-2, 4]) c.rect(1, y, 1, 3, GRAY)
    for (let i = 0; i < storm; i++) {
      const p = (s * 0.9 + i / 3) % 1
      const x = [22, 30, 26][i] ?? 22
      if (p < 0.7) c.rect(x, -18 + 60 * p * p, 6, 1, PAPER)
      else for (const dx of [-1, 2, 5]) c.rect(x + dx * (0.6 + p), 11 - 6 * (p - 0.7), 1, 1, PAPER)
    }
  },
  helper: cook,
  // Dinner is served
  goal: c => {
    c.rect(41, -1, 2, 1, GOLD)
    c.rect(38, 0, 8, 2, LINE)
    c.rect(37, 2, 10, 3, LINE)
    c.rect(39, 1, 2, 2, PAPER)
    c.rect(36, 5, 12, 1, PAPER)
    c.rect(36, 6, 12, 2, RED)
    for (const x of [38, 44]) c.rect(x, 8, 2, 4, WOOD)
  },
}
