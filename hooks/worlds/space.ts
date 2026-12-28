import { astronaut, DOME, SUIT } from '../clawd'
import { BLUE, GOLD, GRAY, GREEN, LINE, MINT, PALE, PAPER, PURPLE, RED, RIM, SAND, WOOD } from '../draw'

import { ASLEEP, cheers, DECK, HIM, INKS, jumps, lines, pileAt, rests, track, writing } from './play'
import type { Play, World } from './play'

const CARROT = '#e08a3c', SCREEN = '#26332f'

/** Nothing holds him down here. */
const afloat = <T extends Play>(play: T): T => ({
  ...play,
  pose: (t: number, s: number) => {
    const pose = play.pose(t, s)
    return { ...pose, up: (pose.up ?? 0) + 2 + 2 * Math.sin(s * 1.4) }
  },
})

// ---- What he does ----

/** He joins up the stars, and it turns out to be someone he knows. */
const STARS = [[24, -4], [34, -4], [34, 4], [24, 4]] as const
const JOINS = 0.6
const think: Play = {
  pose: t => ({ x: 1, right: Math.floor(t / JOINS) % 2 === 0 ? 3 : 2 }),
  draw: (c, { t }) => {
    const n = Math.floor((t % 5) / JOINS)
    STARS.forEach(([x, y], i) => {
      const [toX, toY] = STARS[(i + 1) % STARS.length] ?? [x, y]
      if (i < n) c.line(x, y, toX, toY, GRAY)
    })
    if (n > 4) for (const x of [26, 32]) c.rect(x, 5, 1, 2, GRAY)
    for (const [x, y] of [...STARS, [27, -1], [31, -1]] as const) c.rect(x, y, 1, Math.floor(t * 2 + x + y) % 4 === 0 ? 1 : 2, GOLD)
  },
}

const readAct: Play = {
  pose: t => ({ right: 1 + Math.sin(t) }),
  eyes: () => 'wink',
  draw: (c, { t }) => {
    c.line(27, 5, 25, 11, LINE)
    c.line(28, 5, 30, 11, LINE)
    for (const dy of [0, 1, 2]) c.line(23, 4 + dy, 31, dy, dy === 2 ? GRAY : PALE)
    c.rect(30, -1, 2, 4, GOLD)
    // What he looks at
    c.rect(34, -6, 2, 2, t % 1.6 < 1.3 ? GOLD : PAPER)
  },
}

/** A satellite that needs a turn or two of the wrench. */
const SATELLITE = ['bbb.gg.bbb', 'bbbggggbbb', 'bbb.gg.bbb', 'bbb.gg.bbb'], WRENCH = [['.LL.', 'LL..', 'LL..', '.LLL', '..LL'], ['L..L', 'LLLL', '.LL.', '.LL.', '.LL.']] as const
const edit: Play = {
  pose: t => ({ x: 1, right: 1 + Math.sin(t * 7) }),
  draw: (c, { t, him: { hand: [x, y] } }) => {
    c.sprite(26, 4, SATELLITE, INKS)
    c.rect(30, 2, 2, 2, t % 3 > 2 ? GREEN : RED)
    c.sprite(x + 1, y - 4, WRENCH[Math.sin(t * 7) > 0 ? 1 : 0], INKS)
    if (t % 0.9 < 0.2) for (const [dx, dy] of [[25, 3], [27, 9]] as const) c.rect(dx, dy, 1, 1, GOLD)
  },
}

/** Seconds from one launch to the next, and when in that it lifts off. */
const LAUNCH = 5, OFF = 2.1
const SMALL_ROCKET = ['..rr..', '.pppp.', '.pbbp.', '.pbbp.', '.pppp.', '.pppp.', 'rppppr', 'r.gg.r']
const command: Play = {
  pose: t => {
    const p = t % LAUNCH
    return { x: 1, right: p < OFF ? 0 : track(p, [OFF, 0], [OFF + 0.4, 3], [LAUNCH - 0.5, 3], [LAUNCH, 0]) }
  },
  eyes: t => (t % LAUNCH > OFF + 0.4 && t % LAUNCH < LAUNCH - 0.6 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const p = t % LAUNCH
    const up = Math.max(0, p - OFF) ** 2 * 16
    const y = Math.round(4 - up) + (p > OFF - 0.6 && p < OFF ? Math.floor(t * 12) % 2 : 0)
    if (p < OFF) c.letter(24, 2, `${3 - Math.floor(p / 0.7)}`, LINE)
    c.sprite(28, y, SMALL_ROCKET, INKS)
    if (p > OFF) {
      c.rect(30, y + 8, 2, 3 + (Math.floor(t * 12) % 2), GOLD)
      if (p < OFF + 1.2) for (const dx of [26, 34]) c.rect(dx + (dx - 30) * Math.floor((p - OFF) * 1.5) / 2, 10, 2, 2, PALE)
    }
  },
}

/** Seconds for one visit, and when they wave. */
const VISIT = 6, WAVES = 1.6
const SAUCER = ['...mmmm...', '..mGGGGm..', '..mkGGkm..', 'gggggggggg', '.yggyyggy.']
const web: Play = {
  pose: t => ({ x: 1, right: t % VISIT > WAVES && t % VISIT < VISIT - 1.4 ? 3 + Math.sin(t * 9) : 0 }),
  eyes: t => (t % VISIT > WAVES + 0.6 && t % VISIT < VISIT - 1 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    const p = t % VISIT
    const y = track(p, [0, -26], [1.4, 0], [VISIT - 1.2, 0], [VISIT, -26])
    c.sprite(24 + 2 * Math.round(Math.sin(p * 1.3)), Math.round(y + Math.sin(t * 3)), SAUCER, INKS)
  },
}

const reply: Play = {
  pose: writing,
  draw: (c, { t }) => {
    c.rect(23, -1, 13, 10, GRAY)
    c.rect(24, 0, 11, 8, SCREEN)
    lines(c, t, [25, 1], [8, 6, 7], MINT)
  },
}

/** The hold has to shut. */
const compact: Play = {
  pose: jumps,
  under: (c, t) => {
    const high = pileAt(t)
    c.rect(HIM - 2, DECK - high, 16, high, GRAY)
    for (const x of [HIM, HIM + 10]) c.rect(x, DECK - high, 2, high, GOLD)
  },
}

const idle = rests(s => ({ x: Math.sin(s * 0.5) > 0 ? 1 : 0, left: 1, right: 1 }), (c, { t, s }) => {
  if (t > ASLEEP) return
  // A planet with a ring, and its moon, which goes behind it
  const at = s * 0.9
  const moon = (): void => c.rect(2 * Math.round((29 + 7 * Math.cos(at)) / 2), Math.round(-3 + 3 * Math.sin(at)), 2, 2, PALE)
  if (Math.sin(at) < 0) moon()
  c.disc(29, 0, 4, RIM)
  c.rect(26, -2, 6, 1, SAND)
  c.rect(27, 3, 5, 1, WOOD)
  c.line(22, 2, 35, -1, PURPLE)
  if (Math.sin(at) >= 0) moon()
})

/** Nothing but noise on the radio. */
const stuck: Play = {
  pose: t => ({ x: 1, right: t % 1.8 < 0.2 ? -1 : track(t % 1.8, [0.2, 0], [1, 2], [1.8, 2]) }),
  eyes: t => (t % 3.6 > 2.8 ? 'shut' : 'open'),
  draw: (c, { t }) => {
    c.line(33, 5, 35, -3, LINE)
    c.rect(24, 5, 12, 7, GRAY)
    c.rect(25, 6, 6, 4, SCREEN)
    const n = Math.floor(t * 9)
    for (let i = 0; i < 5; i++) c.rect(25 + i, 6 + ((n * 3 + i * i * 5) % 4), 1, 1, PALE)
    c.rect(33, 7, 2, 2, RED)
  },
}

// ---- Space ----

const ROCKET = ['....rr....', '....rr....', '...rrrr...', '...rrrr...', '..ppppLL..', '..ppppLL..', '..pggggL..', '..pgbbgL..', '..pgbbgL..', '..pggggL..', '..ppppLL..', 'r.ppppLL.r', 'rrrrrrrrrr', 'rrppppLLrr', 'rrppppLLrr', 'r...gg...r']

export const space: World = {
  plays: { think: afloat(think), read: afloat(readAct), edit: afloat(edit), command: afloat(command), web: afloat(web), reply: afloat(reply), compact, done: afloat(cheers(0.9)), idle: afloat(idle), stuck: afloat(stuck) },
  bare: [],
  ducks: 18,
  from: -6,
  hat: DOME,
  skin: SUIT,
  // He drifts in on his cord
  arrives: afloat({
    lasts: 3,
    pose: t => ({ lean: track(t, [0, 26], [2.4, 0]), up: track(t, [0, 16], [1.2, 10], [2.4, 0]), left: 2 * Math.sin(t * 6), right: -2 * Math.sin(t * 6), x: -1 }),
    eyes: t => (t > 2.3 ? 'happy' : 'open'),
    draw: (c, { t, him: { hand: [x, y] } }) => {
      if (t < 2.6) c.line(4, 5, x - 15, y, LINE)
    },
  }),
  // Everything turns around him
  broods: {
    lasts: 5,
    pose: (t, s) => ({ up: 3 + Math.sin(s * 1.4), x: Math.cos(t * 3), lean: t > 3.6 ? 2 * Math.round(Math.sin(t * 6)) : 0 }),
    eyes: t => (t > 3.6 ? 'shut' : 'open'),
    draw: (c, { t }) => [RED, BLUE, GOLD].forEach((color, i) => {
      const at = t * (2 + t * 0.4) + i * 2.1
      // Those at the back are behind him
      if (Math.sin(at) > -0.3) c.rect(2 * Math.round((HIM + 5 + 13 * Math.cos(at)) / 2), Math.round(1 + 5 * Math.sin(at)), i === 2 ? 4 : 2, i === 2 ? 3 : 2, color)
    }),
  },
  bored: [
    // Juice, in a blob, until he gets hold of it
    afloat({
      lasts: 5.5,
      pose: t => ({ x: 1, right: t < 3.4 ? 1 : 0, lean: t > 3.2 && t < 3.7 ? 2 : 0 }),
      eyes: t => (t > 3.6 ? 'happy' : 'open'),
      draw: (c, { t, him: { eye: [, y] } }) => {
        if (t > 3.5) return
        const x = 2 * Math.round(track(t, [0.4, 32], [1.6, 26], [2.2, 28], [3.4, 20]) / 2)
        c.rect(x, Math.round(y + 2 + Math.sin(t * 4)), 4, 4, CARROT)
        if (Math.sin(t * 7) > 0) c.rect(x + 4, y + 3, 1, 1, CARROT)
      },
    }),
    // A sneeze goes a long way here
    afloat({
      lasts: 4.5,
      pose: t => ({ lean: track(t, [1.4, 0], [1.5, 2], [1.9, -6], [4, 0]), up: track(t, [1.5, 0], [2, 5], [4, 0]), squash: track(t, [0.4, 0], [1.3, 2], [1.5, 0]), left: t > 1.5 && t < 3.6 ? 2 * Math.sin(t * 12) : 0, right: t > 1.5 && t < 3.6 ? -2 * Math.sin(t * 12) : 0 }),
      eyes: t => (t > 0.5 && t < 1.8 ? 'shut' : 'open'),
      draw: (c, { t }) => {
        if (t > 1.5 && t < 2.3) for (const [vx, vy] of [[14, -4], [18, 0], [15, 4]] as const) c.rect(22 + vx * (t - 1.5), 6 + vy * (t - 1.5), 1, 1, BLUE)
      },
    }),
    // A shooting star. He catches it, has a look, and lets it go again.
    {
      lasts: 6.5,
      pose: (t, s) => ({ x: t < 4.6 ? 1 : 0, up: 2 + 2 * Math.sin(s * 1.4) * (t > 2 ? 1 : 0) + track(t, [1, 0], [1.5, 6], [2.1, 0]), right: track(t, [0.8, 0], [1.4, 5], [2.4, 3], [4.4, 3], [4.7, 5], [5.2, 0]) }),
      eyes: t => (t > 2.2 && t < 4.4 ? 'happy' : 'open'),
      draw: (c, { t, him: { hand: [x, y] } }) => {
        const p = t < 1.5 ? 1 - t / 1.5 : t > 4.6 ? (t - 4.6) / 0.9 : 0
        if (p > 1) return
        const [sx, sy] = [2 * Math.round((x + 2 + 16 * p) / 2), Math.round(y - 1 - 14 * p)]
        if (p > 0) c.line(sx + (t < 2 ? 3 : 0), sy, sx + (t < 2 ? 8 : -5), sy + (t < 2 ? -4 : 5), RIM)
        c.rect(sx, sy, 4, 2, GOLD)
        c.rect(sx + 1, sy - 1, 2, 4, GOLD)
      },
    },
  ],
  // A satellite that sends its beeps
  leftOn: (c, s) => {
    c.sprite(25, Math.round(Math.sin(s * 1.4)), SATELLITE, INKS)
    if (s % 1.4 < 0.5) for (const x of [28, 33]) c.rect(x, -4, 1, 2, GOLD)
  },
  sends: { rows: ['..pppp.r', 'bppppppr', '..pppp.r'], inks: INKS },
  prize: { rows: ['..yy..', 'yyyyyy', '.yyyy.', '.y..y.'], inks: INKS },
  // His rocket. Meteors come down when commands keep failing.
  behind: (c, { storm, s }) => {
    c.sprite(-6, -4, ROCKET, INKS)
    for (let i = 0; i < storm; i++) {
      const p = (s * 0.8 + i / 3) % 1
      const [x, y] = [34 - i * 13 - 12 * p, -22 + 34 * p]
      c.rect(x, y, 2, 2, RIM)
      c.line(x + 2, y - 1, x + 4, y - 4, RED)
    }
  },
  helper: astronaut,
  // A flag on a small moon
  goal: c => {
    c.rect(41, -2, 1, 10, LINE)
    c.rect(42, -2, 6, 4, RED)
    c.rect(38, 8, 8, 1, PALE)
    c.rect(36, 9, 12, 3, PALE)
    for (const x of [38, 44]) c.rect(x, 10, 2, 1, GRAY)
  },
}
