import type { World as Name } from '../../types'
import { BLUE, CLAY, GOLD, GRAY, INK, PALE, PAPER, PURPLE, RED, RIM, SOOT, WOOD } from '../draw'
import { BURNT, FEDORA, POINTED, putHat, TOP_HAT } from '../clawd'
import type { Eyes, Hat, Pose, Skin, Spot } from '../clawd'
import type { Canvas } from '../draw'
import { HIM, INKS, strides, track } from './play'

// Now and then someone comes by whom nobody expected, from the left, where the helpers would be, and does something to him.

/** What is done to him: how he holds himself, his eyes, how many dots he is pulled down, what he has on his head if that isn't his hat, and what he looks like. */
type Grip = { pose: Partial<Pose>; eyes?: Eyes; down?: number; hat?: Hat; skin?: Skin }
/** `y` is 0 on the message box's line here, and what is above it is below 0. */
export type Surprise = {
  lasts: number
  draw: (c: Canvas, t: number) => void
  /** Drawn in front of him. `head` is the top left dot of his head when he stands still, or at the desk wherever it is. */
  over?: (c: Canvas, t: number, head: Spot) => void
  /** For as long as this gives something, he lets go of whatever he was doing. */
  grabs?: (t: number) => Grip | undefined
}

type Rows = readonly string[]
const mirrored = (rows: Rows): Rows => rows.map(row => [...row].reverse().join(''))
/** One of two steps, so many times a second. */
const step = (t: number, [one, other]: readonly [Rows, Rows], speed: number): Rows => (Math.floor(t * speed) % 2 === 0 ? one : other)
/** By whole characters, or it would smear. */
const across = (t: number, ...keys: readonly (readonly [number, number])[]): number => 2 * Math.round(track(t, ...keys) / 2)

const CAT = ['g.......g..g', 'g.......gggg', 'g.......gkgk', '.ggggggggggg', '..gggggggg..', '..gggggggg..'], CAT_SITS = ['....g..g....', '....gggg....', '....kggk....', '....gggg....', '...gggggg...', '...gggggg...', '...gggggg...']
const DINO = ['.......GGGGGG.', '.......GkGGGGG', '.......GGGGGGG', '.......GGGG...', 'G.....GGGGG...', 'GG...GGGGGGG..', 'GGGGGGGGGG.G..', '.GGGGGGGGG....', '..GGGGGGG.....'], ROARS = ['.....GGGGGG...', '.....GkGGGGGG.', '.....GGGGG....', '.....GGGrrr...', '.....GGGGGGGG.', 'G.....GGGGG...', 'GG...GGGGGGG..', 'GGGGGGGGGG.G..', '.GGGGGGGGG....', '..GGGGGGG.....']
const SNAIL = ['..rrrr..m.m.', '.rryyrr.m.m.', '.ryrryr.mmmm', '.rryyrr.mkmm', '.mrrrrmmmmm.', 'mmmmmmmmmm..']
const COW = ['..........p.p.', 'p.........pppp', 'pppppppppppkpp', 'ppkkpppkkpprrr', 'ppkkppppkpp...', '.ppppppppp....', '.pp.....pp....', '.pp.....pp....']
const SAUCER = ['.....mmmm.....', '....mGGGGm....', '....mkGGkm....', 'gggggggggggggg', '.gyggyggyggyg.']
const WHALE = ['......bbbbbbbb......', 'b.b..bbbbbbbbbbbb...', 'bbb.bbbbbbbbbbbbbb..', '.bbbbbbbbbbbbbbkbb..', '..bbbbbbbbbbbbbbbbb.', '....ppppppppppppbb..', '......pppppppppp....', '........bbb.........']
const THIEF = ['.......cccccc.', '.SSSS..kpkkpk.', 'SSSSSS.cccccc.', 'SSyySSckpkpkp.', 'SSyySScpkpkpk.', 'SSSSSS.kpkpkp.', '.SSSS..c....c.']
const DRAGON = [['..r...r.......', '..rr..rr......', '...rrrrr..GGG.', '....GGGGGGGkGG', 'G..GGGGGGGGGGG', 'GGGGGGGGG.GG..', '.GG..G..G.....'], ['..............', '..........GGG.', '....GGGGGGGkGG', 'G..GrrGrrGGGGG', 'GGGrrGrrG.GG..', '.GGr.Gr.G.....', '..............']] as const
const MOUSE = [['.......ppp.', '.......ppp.', '...lllllll.', 'l.lllllllkl', '.lllllllll.', '...l.l.l.l.'], ['.......ppp.', '.......ppp.', '...lllllll.', '..lllllllkl', 'llllllllll.', '..l.l.l.l..']] as const
const CHEESE = ['....yy', '..yyyy', 'yywyyy', 'yyyywy']
const SINGER = ['p..........p', 'pp.gggggg.pp', '.pggggggggp.', '..cccccccc..', '..ckcccckc..', '..cccccccc..', '..cccccccc..', '.cPPPPPPPPc.', '.PPPPyyPPPP.', 'PPPPPPPPPPPP', 'PPPPPPPPPPPP']
const TURTLE = ['...GGGGG....', '..GGmGmGG.mm', '.GGGGGGGGGmk', '.mmmmmmmmmmm', '..mm...mm...']

/** Back and forth by a whole character, so many times a second, between two moments. */
const rattles = (t: number, from: number, to: number, speed = 9): number => (t > from && t < to ? 2 * (Math.floor(t * speed) % 2) : 0)
/** Pressed flat for a moment when he lands. */
const lands = (t: number, at: number): number => track(t, [at - 0.05, 0], [at + 0.1, 3], [at + 0.4, 0])
/** His hat on its way through the air, from one place to another, `high` dots above both. */
const flies = (c: Canvas, hat: Hat, p: number, from: Spot, to: Spot, high: number): void =>
  putHat(c, hat, 2 * Math.round((from[0] + (to[0] - from[0]) * p) / 2), Math.round(from[1] + (to[1] - from[1]) * p - 4 * high * p * (1 - p)))
/** Where his hat sits when he stands still. */
const head = (): Spot => [HIM, -10]

/** When an arm of the kraken comes up beside him, has him, pulls, and spits him out, and when he has landed and is dry again. */
const COMES = 2.6, HOLDS = 3.5, PULLS = 4.6, SPITS = 6.8, LANDS = 7.6, DRY = 9
/** How far down he is by then. Higher than he is tall, with a hat. */
const pulled = (t: number): number => Math.round(track(t, [HOLDS, 0], [PULLS, 2], [PULLS + 0.7, 22], [SPITS, 22], [SPITS + 0.4, -12], [LANDS, 0]))
/** The left side of the hole in the floor, while there is one: only around the arm at first, and under him as well once he is pulled down. */
const HOLE_ENDS = 30
const holeAt = (t: number): number | undefined => (t < COMES || t > LANDS ? undefined : t < PULLS ? 24 : HIM - 2)
const SPLINTERS = ['w...', 'w...', 'ww..', 'ww.w', 'wwww', 'wwww']
/** So many pieces of wood that fly up from `x` and turn over as they do, `t` seconds after it broke. */
const planks = (c: Canvas, t: number, x: number, many: number): void => {
  if (t > 0 && t < 1.1) for (let i = 0; i < many; i++) {
    const [aside, isFlat] = [(i - (many - 1) / 2) * 7 * t, Math.floor(t * 7 + i) % 2 === 0]
    c.rect(2 * Math.round((x + aside) / 2), 2 * Math.round((-4 - (64 + (i % 3) * 22) * t * (1.1 - t)) / 2), isFlat ? 4 : 2, isFlat ? 2 : 4, i % 2 === 0 ? WOOD : RIM)
  }
}
/** He is pulled this way and that. */
const struggles = (t: number): number => (t > HOLDS && t < PULLS + 0.7 ? 2 * (Math.floor(t * 7) % 2) : 0)

/** Where the saucer is: over the cow, over him, and gone. */
const saucerAt = (t: number): Spot => [across(t, [0, -34], [3.5, -34], [4.4, HIM - 1], [7.4, HIM - 1], [8.8, -50]), Math.round(track(t, [0.8, -48], [1.8, -30], [7.6, -30], [9, -50]) + Math.sin(t * 3))]
/** How far up the whale has taken him. */
const rides = (t: number): number => Math.round(track(t, [2.8, 0], [4, 10], [5, 6], [6.2, 12], [7.4, 12]))
/** When the dragon's fire comes and goes, and when he shakes off the soot. */
const FIRES = 2.8, OUT = 4.6, SHAKES = 6.8
const BURNT_HAT: Hat = POINTED.slice(2).map(row => row.replace(/[py]/g, 'd'))
/** Which way the mouse pulls him. */
const steers = (t: number): number => (Math.floor(t * 1.8) % 2 === 0 ? -1 : 1)
/** When the balloon has had enough. */
const POPS = 6

export const SURPRISES: Readonly<Record<Name, Surprise>> = {
  // Something large lives down there. First it looks in through the porthole, which the ship draws itself.
  ship: {
    lasts: DRY,
    draw: (c, t) => {
      // The floor breaks where its arm comes up, and again when it takes him down with it. The pieces are back before he is.
      planks(c, t - COMES, 25, 6)
      planks(c, t - PULLS, 17, 8)
      const left = holeAt(t)
      if (left !== undefined) for (let x = left; x < HOLE_ENDS; x += 2) c.rect(x, -2, 2, 2, Math.floor(x / 2 + t * 4) % 3 === 0 ? PALE : BLUE)
      if (t > SPITS + 0.3 && t < LANDS) for (let i = 0; i < 5; i++) c.rect(6 + i * 5 - (i % 2), 2 * Math.round(track(t, [SPITS + 0.3, -36 - (i % 3) * 6], [LANDS, 0]) / 2) - 2, 4, 2, i % 2 === 0 ? WOOD : RIM)
    },
    over: (c, t) => {
      const [aside, down] = [struggles(t), pulled(t)]
      if (t > COMES && t < PULLS + 1) {
        // Up beside him, and then around him
        const high = Math.round(track(t, [COMES, 0], [COMES + 0.5, 14], [HOLDS - 0.2, 14], [HOLDS, 5]))
        for (let j = 0; j < high; j++) {
          const x = 24 + (high > 6 ? 2 * Math.round(Math.sin(t * 5 + Math.floor(j / 4))) : 0)
          c.rect(x, down - j - 1, high - j < 4 && high > 6 ? 2 : 4, 1, PURPLE)
          if (j % 4 === 1 && high - j > 4) c.rect(x, down - j - 1, 2, 1, PALE)
        }
        const long = Math.round(track(t, [HOLDS - 0.2, 0], [HOLDS + 0.2, 20]))
        if (long > 0) c.rect(26 - long + aside, down - 4, long, 3, PURPLE)
        if (long > 19) c.rect(HIM - 2 + aside, down - 7, 2, 3, PURPLE)
      }
      // The broken ends of the floor, which he goes down behind
      const edge = holeAt(t)
      if (edge !== undefined) {
        c.sprite(edge - 4, -6, SPLINTERS, INKS)
        c.sprite(HOLE_ENDS, -6, mirrored(SPLINTERS), INKS)
      }
      // All that is left of him for a while
      if (t > PULLS + 0.6 && t < SPITS) for (let i = 0; i < 3; i++) {
        const p = (t * 1.3 + i / 3) % 1
        c.rect(HIM + 2 + i * 4, -2 - Math.round(6 * p), 2, 2, p < 0.7 ? PALE : BLUE)
      }
      if (t > SPITS + 0.2) for (let i = 0; i < 5; i++) {
        const p = (t * 1.5 + i / 5) % 1
        c.rect(HIM - 2 + i * 4, Math.round(-12 + 11 * p) + Math.min(0, down), 1, 2, BLUE)
      }
    },
    grabs: t => {
      if (t < COMES) return undefined
      const isUp = t > SPITS && t < LANDS
      const shakes = t > LANDS + 0.4 && t < DRY - 0.5 ? 2 * (Math.floor(t * 9) % 2) : 0

      return {
        pose: { x: t < HOLDS ? 1 : 0, lean: struggles(t) + shakes, up: t < HOLDS && t < COMES + 0.2 ? 2 : 0, left: t < LANDS ? 4 : 0, right: t < LANDS ? 4 : 0, squash: track(t, [LANDS - 0.05, 0], [LANDS + 0.1, 3], [LANDS + 0.4, 0]) },
        eyes: isUp || shakes > 0 || (t > HOLDS && t < PULLS && t % 0.6 < 0.3) ? 'shut' : t > DRY - 0.5 ? 'happy' : 'open',
        down: pulled(t),
      }
    },
  },
  // It lives here, and he works for it. Whatever he is doing, it sits on his head.
  desk: {
    lasts: 9.5,
    draw: () => undefined,
    over: (c, t, [left, top]) => {
      const p = track(t, [2.4, 0], [2.9, 1], [6.8, 1], [7.3, 0])
      const x = across(t, [0, -56], [2.2, -16], [7.3, -16], [9.4, -56])
      const isUp = p > 0.99
      if (isUp || (t > 2 && t < 2.4)) {
        const [at, floor] = isUp ? [left, top] : [x, 0]
        c.sprite(at, floor - 7, CAT_SITS, INKS)
        // Its tail hangs down beside his face
        if (isUp) c.rect(at + 10, floor - 2 + (t % 1 < 0.5 ? 0 : 1), 2, 4, INKS.g)
        return
      }
      const rows = [...CAT, ...(Math.floor(t * 6) % 2 === 0 ? ['..g.g..g.g..', '..g.g..g.g..'] : ['...gg...gg..', '..g..g.g..g.'])]
      c.sprite(2 * Math.round((x + (left - x) * p) / 2), Math.round(-8 + (top + 1) * p - 20 * p * (1 - p)), t < 4 ? rows : mirrored(rows), INKS)
    },
  },
  // They didn't all die out. This one thinks he is a toy.
  cave: {
    lasts: 9,
    draw: () => undefined,
    over: (c, t) => {
      const x = across(t, [0, -58], [2, -28], [3.4, -28], [4, -8], [6.2, -8], [8.8, -58]) + rattles(t, 4.2, 5.8, 5)
      const isRoaring = t > 2.1 && t < 3.3
      if (isRoaring || (t > 3.9 && t < 6)) {
        c.sprite(x, -12, [...ROARS, '...GG.GG......', '...GG.GG......'], INKS)
        if (isRoaring) for (const y of [-13, -9, -6]) c.rect(x + 14 + rattles(t, 0, 9, 8), y, 2, 1, GOLD)
        return
      }
      const rows = [...DINO, ...(Math.floor(t * 5) % 2 === 0 ? ['...GG..GG.....', '...GG...GG....'] : ['....GG.GG.....', '....GGGG......'])]
      c.sprite(x, -11, t < 6 ? rows : mirrored(rows), INKS)
    },
    grabs: t => {
      if (t < 2.1 || t > 8) return undefined
      const isHeld = t > 4.1 && t < 5.8
      return {
        pose: {
          x: -1,
          lean: isHeld ? -2 + 2 * rattles(t, 4.2, 5.8, 5) : rattles(t, 2.3, 3.8),
          up: track(t, [2.1, 0], [2.25, 4], [2.45, 0], [4.1, 0], [4.3, 5], [5.8, 5], [6, 0]),
          left: t < 6 ? 4 : 0, right: t < 6 ? 4 : 0,
          squash: lands(t, 6),
        },
        eyes: isHeld || (t > 6 && t < 7) ? 'shut' : 'open',
      }
    },
  },
  // It has been in the paint, and it doesn't go around anyone
  painter: {
    lasts: 10,
    draw: () => undefined,
    over: (c, t) => {
      const x = across(t, [0, -56], [3.4, -6], [6.4, 24])
      const colors = [RED, GOLD, BLUE, PURPLE]
      const isGone = (at: number): boolean => (at + 42) / 60 < track(t, [7, 0], [8.4, 1])
      for (let at = -42; at < x; at += 2) {
        const color = colors[Math.floor((at + 42) / 4) % 4]
        // Right across his face, until he shakes it off
        if (at >= HIM && at < HIM + 12) {
          if (t < 7.6) c.rect(at + rattles(t, 7, 8.2), -6, 2, 2, color)
        }
        else if (at < HIM - 2 && !isGone(at)) c.rect(at, -1, 2, 1, color)
      }
      if (t > 7.3) for (let i = 0; i < 5; i++) {
        const p = (t - 7.3) / 0.8
        if (p < 1) c.rect(HIM + 6 + (i - 2) * (3 + 6 * p), Math.round(-6 - 10 * p * (1 - p) + 5 * p), 2, 2, colors[i % 4])
      }
      if (t < 7.2) c.sprite(x, -6 - Math.round(track(t, [3.1, 0], [3.7, 2], [5.5, 2], [6.1, 0], [6.5, 0], [7.2, -8])), SNAIL, INKS)
    },
    grabs: t => {
      if (t < 2.8 || t > 9.4) return undefined
      const isUnder = t > 3.6 && t < 6
      return {
        pose: { x: t < 4.6 ? -1 : t < 7 ? 1 : 0, lean: rattles(t, 7, 8.2), squash: isUnder ? 1 : 0, left: t < 6.2 ? 3 : 0, right: t < 6.2 ? 3 : 0 },
        eyes: (t > 4 && t < 5.6) || (t > 6.9 && t < 8.3) ? 'shut' : t > 8.3 ? 'happy' : 'open',
      }
    },
  },
  // They only want the cow. They try him as well, but he is too heavy.
  farm: {
    lasts: 10,
    draw: (c, t) => {
      const x = -34
      const up = Math.round(track(t, [2, 0], [3.4, 24]))
      if (t < 3.4) c.sprite(across(t, [0, -58], [1.4, x]), -8 - up, up > 0 && Math.floor(t * 8) % 2 === 0 ? mirrored(COW) : COW, INKS)
      const [at, y] = saucerAt(t)
      if ((t > 1.9 && t < 3.4) || (t > 4.6 && t < 7)) for (let j = y + 5; j < 0; j++) if (j % 4 === 0) c.rect(at + 4 - Math.round((j - y) / 6), j, 6 + 2 * Math.round((j - y) / 6), 1, GOLD)
    },
    over: (c, t) => {
      const [at, y] = saucerAt(t)
      if (t > 0.8) c.sprite(at, y, SAUCER, INKS)
    },
    grabs: t => {
      if (t < 4.4 || t > 9) return undefined
      const isUp = t > 4.8 && t < 7.2
      return {
        pose: {
          lean: isUp ? 2 * Math.round(Math.sin(t * 6)) : 0,
          up: track(t, [4.8, 0], [6, 9], [6.3, 6], [6.6, 9], [7, 7], [7.2, 0]),
          left: isUp ? 2 + 3 * Math.sin(t * 14) : 0, right: isUp ? 2 - 3 * Math.sin(t * 14) : 0,
          squash: lands(t, 7.2),
        },
        eyes: t > 7.2 && t < 8.2 ? 'shut' : 'open',
      }
    },
  },
  // A whale. There is no water, and it doesn't mind. It gives him a ride.
  space: {
    lasts: 10,
    draw: (c, t) => {
      const x = across(t, [0, -66], [2.8, HIM - 4], [7.4, HIM - 4], [10, 44])
      const y = t < 7.4 ? -8 - rides(t) : -20 - Math.round(track(t, [7.4, 0], [10, 12]))
      c.sprite(x, y, Math.floor(t * 2) % 2 === 0 ? WHALE : WHALE.map((row, i) => (i === 7 ? '.......bbb..........' : i === 1 ? `..b${row.slice(3)}` : row)), INKS)
    },
    grabs: t => {
      if (t < 2 || t > 9.6) return undefined
      const isRiding = t > 2.6 && t < 7.4
      return {
        pose: {
          x: isRiding ? 1 : 0,
          up: t < 7.4 ? Math.max(rides(t) + 8, 0) * (t < 2.6 ? track(t, [2, 0], [2.6, 1]) : 1) : track(t, [7.4, 20], [9.2, 0]),
          left: isRiding ? 3 + Math.sin(t * 8) : t < 9 ? 3 : 0, right: isRiding ? 3 - Math.sin(t * 8) : t < 9 ? 3 : 0,
          squash: lands(t, 9.2),
        },
        eyes: isRiding ? 'happy' : 'open',
      }
    },
  },
  // Right behind the detective's back. The hat doesn't fit him, though.
  detective: {
    lasts: 9.5,
    draw: () => undefined,
    over: (c, t) => {
      const isOff = t > 4
      const x = across(t, [0, -58], [1, -42], [1.4, -42], [2, -30], [2.4, -30], [3.4, -8], [4, -8], [5.6, -40], [6.8, -40], [8, -62])
      const isMoving = !(t > 5.6 && t < 6.8)
      c.sprite(x, -8 - (isMoving ? Math.floor(t * (isOff ? 12 : 3)) % 2 : 0), isOff ? mirrored(THIEF) : THIEF, { ...INKS, c: CLAY })
      c.rect(x + (isOff ? 1 : 7) + (isMoving ? 2 * (Math.floor(t * 6) % 2) : 0), -1, 4, 1, CLAY)
      if (t > 3.6 && t < 4) flies(c, FEDORA, (t - 3.6) / 0.4, head(), [x - 2, -8], 1)
      else if (t >= 4 && t < 6.4) putHat(c, FEDORA, x - 2, -8)
      else if (t >= 6.4 && t < 7.2) flies(c, FEDORA, (t - 6.4) / 0.8, [x - 2, -8], head(), 6)
    },
    grabs: t => {
      if (t < 3.6 || t > 9) return undefined
      return {
        pose: { x: -1, up: track(t, [4.4, 0], [4.55, 3], [4.7, 0], [4.9, 0], [5.05, 3], [5.2, 0]), left: t > 4.4 && t < 7 ? 3 + 2 * Math.sin(t * 12) : 0, right: t > 4.4 && t < 7 ? 3 - 2 * Math.sin(t * 12) : 0, squash: lands(t, 7.2) / 2 },
        eyes: t > 7.4 ? 'happy' : 'open',
        ...(t < 7.2 && { hat: [] }),
      }
    },
  },
  // The candle was out anyway. Now he is out too.
  wizard: {
    lasts: 10,
    draw: () => undefined,
    over: (c, t) => {
      const x = across(t, [0, -58], [2, -28], [4.8, -28], [7.4, -62])
      const y = Math.round(track(t, [0, -30], [2, -12], [4.8, -12], [7.4, -34]) + Math.sin(t * 4))
      const rows = step(t, DRAGON, 5)
      c.sprite(x, y, t < 5 ? rows : mirrored(rows), INKS)
      // It gets wider and wider, and goes all over him
      const long = Math.round(track(t, [FIRES, 0], [FIRES + 0.5, 38], [OUT, 38], [OUT + 0.3, 0]))
      for (let i = 0; i < long; i += 2) {
        // Round at the end, with tongues that come and go
        const high = Math.min(2 + Math.round((i / 38) * 12), 2 * (long - i)) + 2 * (Math.floor(t * 12 + i / 4) % 2)
        c.rect(x + 14 + i, y + 5 - Math.round(high / 2), 2, high, RED)
        if (i < long - 8) c.rect(x + 14 + i, y + 5 - Math.round(high / 4), 2, Math.ceil(high / 2), GOLD)
      }
      if (t > OUT + 0.3 && t < SHAKES) for (let i = 0; i < 3; i++) {
        const p = (t * 0.8 + i / 3) % 1
        c.rect(HIM + 2 + 4 * i, Math.round(-18 - 9 * p), 2, 2, GRAY)
      }
      // The soot falls off him
      if (t > SHAKES + 0.3 && t < SHAKES + 1.5) for (let i = 0; i < 6; i++) {
        const p = (t * 1.6 + i / 6) % 1
        c.rect(HIM - 4 + i * 4, Math.round(-12 + 11 * p), 2, 1, SOOT)
      }
    },
    grabs: t => {
      if (t < FIRES || t > 9.5) return undefined
      const isBurnt = t > FIRES + 0.4 && t < SHAKES + 0.9
      const isInIt = t > FIRES + 0.4 && t < OUT
      return {
        pose: { x: 0, lean: rattles(t, SHAKES, SHAKES + 1.4) + rattles(t, FIRES + 0.4, OUT, 12), left: isInIt ? 5 : 0, right: isInIt ? 5 : 0 },
        eyes: t > SHAKES && t < SHAKES + 1.4 ? 'shut' : 'open',
        ...(isBurnt && { hat: BURNT_HAT, skin: BURNT }),
      }
    },
  },
  // A colleague. It knows better how to cook.
  kitchen: {
    lasts: 10,
    draw: (c, t) => {
      if (t < 7.6) c.sprite(-14, -4, CHEESE, INKS)
    },
    over: (c, t) => {
      const p = track(t, [2, 0], [2.6, 1], [6.4, 1], [7, 0])
      const x = across(t, [0, -54], [2, -10], [7, -10], [7.6, -26], [9.8, -62])
      const isUp = p > 0.99
      const isGoing = t >= 7
      const rows = isUp ? MOUSE[0] : step(t, MOUSE, 9)
      // On top of his hat it holds on, and pulls him one way and the other
      c.sprite(isUp ? HIM + 2 * steers(t) : 2 * Math.round((x + (HIM - x) * p) / 2), Math.round(-6 - 18 * p - 16 * p * (1 - p)), isGoing || (isUp && steers(t) < 0) ? mirrored(rows) : rows, INKS)
      if (t >= 7.6) c.sprite(x + 12, -5, CHEESE, INKS)
    },
    grabs: t => {
      if (t < 2.5 || t > 9.4) return undefined
      const isLed = t > 2.7 && t < 6.4
      return {
        pose: { x: isLed ? steers(t) : -1, lean: isLed ? 2 * steers(t) : 0, left: isLed ? 2 + 3 * steers(t) : 0, right: isLed ? 2 - 3 * steers(t) : 0, up: isLed ? strides(t) : 0, squash: lands(t, 2.6) / 2 },
        eyes: 'open',
      }
    },
  },
  // It isn't over until she has sung, and nobody keeps his hat on
  orchestra: {
    lasts: 9.5,
    draw: (c, t) => {
      const x = across(t, [0, -56], [2, -26], [7, -26], [9, -56])
      const isSinging = t > 2.4 && t < 6
      c.sprite(x, -11 - (isSinging ? Math.floor(t * 6) % 2 : 0), SINGER, { ...INKS, c: CLAY })
      if (isSinging) c.rect(x + 5, -6, 2, 3, INK)
    },
    over: (c, t) => {
      // What she sings flies over the harp and hits him
      if (t > 2.6 && t < 6) for (let i = 0; i < 3; i++) {
        const p = (t * 1.1 + i / 3) % 1
        c.sprite(2 * Math.round((-18 + 24 * p) / 2), Math.round(-14 + 6 * p - 36 * p * (1 - p)), ['.bb.', '.b.b', '.b..', 'bb..'], INKS)
      }
      if (t > 3.4 && t < 6.2) flies(c, TOP_HAT, track(t, [3.4, 0], [4, 1]), head(), [22, -20 + Math.round(Math.sin(t * 9))], 0)
      else if (t >= 6.2 && t < 7) flies(c, TOP_HAT, (t - 6.2) / 0.8, [22, -20], head(), 1)
    },
    grabs: t => {
      if (t < 2.8 || t > 9) return undefined
      const isBlown = t > 3 && t < 6
      return {
        pose: { x: -1, lean: isBlown ? 4 + rattles(t, 3, 6, 8) : 0, left: isBlown ? 3 : 0, right: isBlown ? 5 : 0, squash: isBlown ? 1 : lands(t, 7) / 2 },
        eyes: isBlown ? 'shut' : t > 7.4 ? 'happy' : 'open',
        ...(t > 3.4 && t < 7 && { hat: [] }),
      }
    },
  },
  // Overtaken. He holds on to it, and that is one too many for the balloon.
  train: {
    lasts: 10,
    draw: () => undefined,
    over: (c, t) => {
      const x = across(t, [0, -56], [3, HIM], [8, HIM], [9.8, -40])
      const isOff = t > 7.9
      if (t > POPS) {
        // On his head, and then home on foot
        const down = Math.round(track(t, [POPS, -26], [POPS + 0.5, -19], [7.9, -19], [8.3, -5]))
        c.sprite(x, down - (isOff ? Math.floor(t * 6) % 2 : 0), isOff ? mirrored(TURTLE) : TURTLE, INKS)
        const p = (t - POPS) / 0.5
        if (p < 1) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1.4]] as const) c.rect(HIM + 5 + dx * (3 + 7 * p), Math.round(-31 + dy * (2 + 5 * p)), 2, 2, RED)
        return
      }
      const y = Math.round(track(t, [0, -34], [2.4, -34], [3, -28], [3.6, -28], [5, -34])) + Math.round(Math.sin(t * 2.4))
      c.rect(x + 3, y, 6, 1, RED)
      c.rect(x + 2, y + 1, 8, 4, RED)
      c.rect(x + 3, y + 5, 6, 1, RED)
      c.rect(x + 3, y + 1, 1, 2, PAPER)
      c.rect(x + 5, y + 6, 1, 3, RIM)
      c.sprite(x, y + 9, TURTLE, INKS)
      if (t > 3.4) for (const at of [HIM - 2, HIM + 12]) c.rect(at, y + 13, 2, 7, CLAY)
    },
    grabs: t => {
      if (t < 2.8 || t > 9.4) return undefined
      const isUp = t > 3.4 && t < POPS
      return {
        pose: { x: 0, up: track(t, [3.6, 0], [5, 6], [POPS, 6], [POPS + 0.4, 0]) + (isUp && t > 3.8 ? Math.round(Math.sin(t * 2.4)) : 0), left: t > 3.2 && t < POPS + 0.4 ? 5 : 0, right: t > 3.2 && t < POPS + 0.4 ? 5 : 0, squash: lands(t, POPS + 0.45) + (t > POPS + 0.5 && t < 7.9 ? 1 : 0) },
        eyes: t > POPS + 0.4 && t < 7.4 ? 'shut' : isUp && t > 4 ? 'happy' : 'open',
      }
    },
  },
}
