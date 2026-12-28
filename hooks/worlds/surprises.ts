import type { World as Name } from '../../types'
import { BLUE, CLAY, GOLD, INK, PALE, PAPER, PURPLE, RED, RIM } from '../draw'
import type { Eyes, Pose } from '../clawd'
import type { Canvas } from '../draw'
import { HIM, INKS, track } from './play'

// Now and then someone comes by whom nobody expected. They stay behind him and to the left, where the helpers would be. Only the kraken does not.

/** `y` is 0 on the message box's line here, and what is above it is below 0. */
export type Surprise = {
  lasts: number
  draw: (c: Canvas, t: number) => void
  /** Drawn in front of him. */
  over?: (c: Canvas, t: number) => void
  /** What it does to him, while it has him: `down` is how many dots he is pulled down. He lets go of whatever he was doing. */
  grabs?: (t: number) => { pose: Partial<Pose>; eyes: Eyes; down: number } | undefined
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

/** When an arm of the kraken comes up beside him, has him, pulls, and spits him out, and when he has landed and is dry again. */
const COMES = 2.6, HOLDS = 3.5, PULLS = 4.6, SPITS = 6.8, LANDS = 7.6, DRY = 9
/** How far down he is by then. Higher than he is tall, with a hat. */
const pulled = (t: number): number => Math.round(track(t, [HOLDS, 0], [PULLS, 2], [PULLS + 0.7, 22], [SPITS, 22], [SPITS + 0.4, -12], [LANDS, 0]))
/** He is pulled this way and that. */
const struggles = (t: number): number => (t > HOLDS && t < PULLS + 0.7 ? 2 * (Math.floor(t * 7) % 2) : 0)

export const SURPRISES: Readonly<Record<Name, Surprise>> = {
  // Something large lives down there
  ship: {
    lasts: DRY,
    draw: (c, t) => {
      for (const [i, x] of [-40, -14].entries()) {
        const high = Math.round(track(t, [0.3 + i * 0.4, 0], [1.6 + i * 0.4, 20 - i * 6], [5.4, 20 - i * 6], [6.6, 0]))
        for (let j = 0; j < high; j++) {
          const at = x + 2 * Math.round(1.6 * Math.sin(t * 2.4 + Math.floor(j / 4) * 0.7 + i * 2))
          c.rect(at, -j - 1, high - j < 4 ? 2 : 4, 1, PURPLE)
          if (j % 4 === 1 && high - j > 4) c.rect(at + (i === 0 ? 2 : 0), -j - 1, 2, 1, PALE)
        }
      }
      const up = Math.round(track(t, [1.4, 0], [2.4, 8], [5.6, 8], [6.4, 0]))
      c.rect(-32, -up, 12, up, PURPLE)
      c.rect(-30, -up - 2, 8, up > 2 ? 2 : 0, PURPLE)
      if (up > 5 && t % 1.7 > 0.15) for (const x of [-30, -24]) {
        c.rect(x, -up + 1, 2, 3, PAPER)
        c.rect(x + 1, -up + 2, 1, 2, INK)
      }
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
  // It lives here, and he works for it
  desk: {
    lasts: 8.5,
    draw: (c, t) => {
      const x = across(t, [0, -56], [2.6, -20], [5.6, -20], [8.2, -56])
      if (t > 2.6 && t < 5.6) {
        c.sprite(x, -7, CAT_SITS, INKS)
        c.rect(x + 9, t % 1 < 0.5 ? -3 : -1, 3, 1, INKS.g)
        return
      }
      const rows = [...CAT, ...(Math.floor(t * 6) % 2 === 0 ? ['..g.g..g.g..', '..g.g..g.g..'] : ['...gg...gg..', '..g..g.g..g.'])]
      c.sprite(x, -8, t < 4 ? rows : mirrored(rows), INKS)
    },
  },
  // They didn't all die out
  cave: {
    lasts: 8,
    draw: (c, t) => {
      const x = across(t, [0, -58], [2.6, -28], [4.8, -28], [7.6, -58])
      if (t > 2.8 && t < 4.6) {
        c.sprite(x, -12, [...ROARS, '...GG.GG......', '...GG.GG......'], INKS)
        for (const dy of [-13, -9, -6]) c.rect(x + 14 + 2 * (Math.floor(t * 8) % 2), dy, 2, 1, GOLD)
        return
      }
      const rows = [...DINO, ...(Math.floor(t * 5) % 2 === 0 ? ['...GG..GG.....', '...GG...GG....'] : ['....GG.GG.....', '....GGGG......'])]
      c.sprite(x, -11, t < 4 ? rows : mirrored(rows), INKS)
    },
  },
  // It has been in the paint
  painter: {
    lasts: 9,
    draw: (c, t) => {
      const x = across(t, [0, -56], [6.4, -18])
      const down = Math.round(track(t, [7, 0], [8, 8]))
      const colors = [RED, GOLD, BLUE, PURPLE]
      for (let at = -42; at < x; at += 2) if (t < 7.6 || (at + 42) / 24 > t - 7.6) c.rect(at, -1, 2, 1, colors[Math.floor((at + 42) / 4) % 4])
      c.sprite(x, -6 + down, SNAIL, INKS)
    },
  },
  // They only want the cow
  farm: {
    lasts: 8,
    draw: (c, t) => {
      const x = -34
      const y = Math.round(track(t, [1.4, -48], [2.6, -30], [5.4, -30], [6.8, -50]) + Math.sin(t * 3))
      const up = Math.round(track(t, [3, 0], [5, 24]))
      if (t > 2.7 && t < 5.2) for (let j = y + 5; j < 0; j++) if (j % 4 === 0) c.rect(x + 4 - Math.round((j - y) / 6), j, 6 + 2 * Math.round((j - y) / 6), 1, GOLD)
      const left = across(t, [0, -58], [1.6, x])
      if (t < 5) c.sprite(left, -8 - up, up > 0 && Math.floor(t * 8) % 2 === 0 ? mirrored(COW) : COW, INKS)
      if (t > 1.4) c.sprite(x + across(t, [5.4, 0], [6.8, -20]), y, SAUCER, INKS)
    },
  },
  // A whale. There is no water, and it doesn't mind.
  space: {
    lasts: 9,
    draw: (c, t) => {
      const x = across(t, [0, -66], [9, 40])
      const y = -33 + Math.round(1.5 * Math.sin(t * 1.6))
      c.sprite(x, y, Math.floor(t * 2) % 2 === 0 ? WHALE : WHALE.map((row, i) => (i === 7 ? '.......bbb..........' : i === 1 ? `..b${row.slice(3)}` : row)), INKS)
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.8 + i / 3) % 1
        c.rect(x + 12 + (i - 1) * 3 * p, y - 1 - 3 * p, 1, 1, GOLD)
      }
    },
  },
  // Right behind the detective's back
  detective: {
    lasts: 7.5,
    draw: (c, t) => {
      const isOff = t > 4.6
      const x = across(t, [0, -58], [1.2, -42], [1.6, -42], [2.4, -34], [2.8, -34], [3.6, -26], [4.6, -26], [6, -62])
      c.sprite(x, -8 - (t < 3.6 || isOff ? Math.floor(t * (isOff ? 12 : 3)) % 2 : 0), isOff ? mirrored(THIEF) : THIEF, { ...INKS, c: CLAY })
      c.rect(x + (isOff ? 1 : 7) + 2 * (Math.floor(t * 6) % 2), -1, 4, 1, CLAY)
    },
  },
  // The candle was out anyway
  wizard: {
    lasts: 8,
    draw: (c, t) => {
      const x = across(t, [0, -58], [2, -32], [5, -32], [7.4, -62])
      const y = Math.round(track(t, [0, -30], [2, -18], [5, -18], [7.4, -34]) + Math.sin(t * 4))
      const rows = step(t, DRAGON, 5)
      c.sprite(x, y, t < 5.2 ? rows : mirrored(rows), INKS)
      if (t > 2.8 && t < 4.2) {
        const long = Math.min(10, Math.round((t - 2.8) * 30)) - 2 * (Math.floor(t * 9) % 2)
        c.rect(x + 14, y + 4, long, 2, GOLD)
        c.rect(x + 14 + Math.max(0, long - 4), y + 3, 4, 4, RED)
      }
    },
  },
  // A colleague
  kitchen: {
    lasts: 7,
    draw: (c, t) => {
      const x = across(t, [0, -54], [2.2, -26], [3.2, -26], [6, -62])
      if (t < 3) c.sprite(-14, -4, CHEESE, INKS)
      const isGoing = t >= 3
      const rows = t > 2.2 && t < 3.2 ? MOUSE[0] : step(t, MOUSE, 9)
      c.sprite(x, -6, isGoing ? mirrored(rows) : rows, INKS)
      if (isGoing) c.sprite(x + 12, -5, CHEESE, INKS)
    },
  },
  // It isn't over until she has sung
  orchestra: {
    lasts: 8,
    draw: (c, t) => {
      const x = across(t, [0, -56], [2, -26], [5.6, -26], [7.6, -56])
      const isSinging = t > 2.4 && t < 5
      c.sprite(x, -11 - (isSinging ? Math.floor(t * 6) % 2 : 0), SINGER, { ...INKS, c: CLAY })
      if (!isSinging) return
      c.rect(x + 5, -6, 2, 3, INK)
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.9 + i / 3) % 1
        c.sprite(2 * Math.round((x + 4 + (i - 1) * 12 * p) / 2), Math.round(-14 - 12 * p), ['.yy.', '.y.y', '.y..', 'yy..'], INKS)
      }
    },
  },
  // Overtaken
  train: {
    lasts: 8,
    draw: (c, t) => {
      const x = across(t, [0, -56], [8, 48])
      const y = -34 + Math.round(1.5 * Math.sin(t * 2))
      c.rect(x + 3, y, 6, 1, RED)
      c.rect(x + 2, y + 1, 8, 4, RED)
      c.rect(x + 3, y + 5, 6, 1, RED)
      c.rect(x + 3, y + 1, 1, 2, PAPER)
      c.rect(x + 5, y + 6, 1, 3, RIM)
      c.sprite(x, y + 9, TURTLE, INKS)
    },
  },
}
