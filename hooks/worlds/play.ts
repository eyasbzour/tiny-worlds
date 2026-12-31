import type { Act, Scene } from '../../types'
import { blend, clawd, hatFor, hopOf, PARTY, REST, RING } from '../clawd'
import type { Eyes, Hat, Him, Little, Mood, Pose, Skin, Spot } from '../clawd'
import { BLUE, BROWN, CLAY, DARK, GOLD, GRAY, GREEN, HEIGHT, INK, LEFT, LINE, MINT, NAVY, PALE, PAPER, PURPLE, RED, SAND, STONE, WIDTH, WOOD } from '../draw'
import type { Canvas } from '../draw'
import { SURPRISES } from './surprises'
import type { Surprise } from './surprises'

/**
 * `s` is how many seconds the world has been running, `age` how many since this act began, and `was` what it was before that.
 * `surprise` is how many seconds ago someone unexpected turned up, while they are there. `since` is how many seconds he has been in this world, `down` how far he has ducked out of sight, from 0 to 1, `crew` who is
 * there to help, and `lift` how many dots the picture is above the message box's line. `sunk` is how far all of it has gone down behind
 * that line, to make way for another world, and `land` how close the goal is, both from 0 to 1.
 */
export type Moment = Scene & { surprise?: number; s: number; age: number; was: Act; since: number; down: number; crew: readonly Helper[]; lift: number; sunk: number; land: number }

/** A subagent at work. It has one of three places beside him, and `age` is how many seconds it has been known. */
export type Helper = Mood & { id: number; place: number; age: number }
/** Seconds until it has what he sends it, and comes up, and how long it stays once its work is over. */
export const FLIES = 1.1, STAYS = 1.9

/** Where his feet are, counted in dots down. His head and his feet both fill whole characters, so nothing dark sticks to him. */
export const DECK = 12
/** Where the row of the message box's line begins, which hides whatever is lower, and how far down everything goes to be out of sight. */
const FLOOR = 16, SINKS = 26
/** The last row of dots is at the bottom of that line. */
const TOP = HEIGHT - FLOOR - 4
/** His left side. */
export const HIM = 8
/** How many dots the picture moves over to make room for the goal. */
export const ROOM = 12

// ---- Time ----

/** From 0 to 1 between two moments, slow at either end. */
export const ease = (t: number, from: number, to: number): number => (1 - Math.cos(Math.max(0, Math.min(1, (t - from) / (to - from))) * Math.PI)) / 2
/** A value that eases from one key to the next: at which second, and what it is there. */
export const track = (t: number, ...keys: readonly (readonly [number, number])[]): number => {
  const next = keys.findIndex(([at]) => at > t)
  const [from, to] = [keys[next - 1], keys[next]]
  if (to === undefined) return keys.at(-1)?.[1] ?? 0

  return from === undefined ? to[1] : from[1] + (to[1] - from[1]) * ease(t, from[0], to[0])
}
/** How high he is while he walks or runs, up and down by half a character, which is the least he can move. */
export const strides = (t: number): number => 2 * (Math.floor(t * 5) % 2)
/** A hop that leaves the ground at `from`: he crouches before it, and gives when he lands. */
export const hop = (t: number, from: number, long: number, high: number): Pick<Pose, 'up' | 'squash'> => {
  const p = (t - from) / long
  const land = from + long

  return { up: p > 0 && p < 1 ? high * 4 * p * (1 - p) : 0, squash: track(t, [from - 0.16, 0], [from - 0.05, 1], [from + 0.05, 0], [land - 0.05, 0], [land + 0.05, 2], [land + 0.2, 0]) }
}

// ---- What he does ----

/** This many dots down, anything he holds is out of sight. */
const BELOW = 18

/** `t` is how many seconds he has been at it. */
type At = { t: number; s: number; him: Him; seed: number }
export type Play = {
  pose: (t: number, s: number) => Partial<Pose>
  eyes?: (t: number) => Eyes
  /** What he stands on. */
  under?: (c: Canvas, t: number) => void
  /** Whatever he has in his hands, and what he does it to. One thing, no more. */
  draw?: (c: Canvas, at: At) => void
}
export const INKS: Readonly<Record<string, string>> = { w: WOOD, g: GRAY, l: LINE, L: PALE, y: GOLD, r: RED, b: BLUE, G: GREEN, p: PAPER, k: INK, P: PURPLE, N: NAVY, S: SAND, B: BROWN, D: DARK, m: MINT, s: STONE }

const zzz = (c: Canvas, s: number): void => {
  const n = Math.floor(s * 0.8) % 4
  for (let i = 0; i < n; i++) c.letter(24 + i * 4, 5 - i * 4, 'z', LINE)
}
/** After how many seconds of rest he falls asleep. */
export const ASLEEP = 150
/** Close to the limit he does this, or collapses, where he would have been thinking. */
const party: Play = { pose: t => ({ ...hop(t % 0.9, 0.3, 0.4, 3), left: 1 + Math.sin(t * 7), right: 1 - Math.sin(t * 7) }), eyes: () => 'happy' }

/** Seconds for one jump on the pile. It goes from 4 dots high to 1 in three of them, and while he is in the air it is filled up again. */
const PRESS = 1.1
export const pileAt = (t: number): number => {
  const [n, p] = [Math.floor(t / PRESS) % 3, t % PRESS]
  const [before, under, after] = ([[1, 4, 3], [3, 3, 2], [2, 2, 1]] as const)[n] ?? [1, 1, 1]

  return Math.round(track(p, [0.3, before], [0.45, under], [0.68, under], [0.76, after]))
}
/** Taking it easy, with `awake` for how he stands, until he falls asleep on the spot. What `draw` adds stays there unless it looks at the time itself. */
export const rests = (awake: (s: number) => Partial<Pose>, draw?: Play['draw']): Play => ({
  pose: (t, s) => (t > ASLEEP ? { squash: 3, left: -1, right: -1 } : awake(s)),
  eyes: t => (t > ASLEEP ? 'shut' : 'open'),
  draw: (c, its) => {
    if (its.t > ASLEEP) zzz(c, its.s)
    draw?.(c, its)
  },
})
export const jumps = (t: number): Partial<Pose> => {
  const { up, squash } = hop(t % PRESS, 0.28, 0.42, 3)
  return { up: up + pileAt(t), squash }
}

/** Close to the limit he does this, or the party, where he would have been thinking. */
const collapsed: Play = { pose: () => ({ squash: 3, left: -1, right: -1 }), eyes: () => 'shut', draw: (c, { s }) => zzz(c, s) }
/** He needs an answer: he waves and hops until someone looks. It is the same in every world, so that one knows it at once. */
const MARK: Hat = ['.yyyy.', 'yy..yy', '....yy', '...yy.', '..yy..', '..yy..', '......', '..yy..']
const mark = (c: Canvas, s: number, x: number, y: number): void => c.sprite(x, y - (Math.floor(s * 1.5) % 2), MARK, INKS)
const asks: Play = {
  pose: t => ({ ...hop(t % 4, 2.6, 0.4, 3), right: t % 4 < 2.4 ? 4 + 2 * Math.sin(t * 9) : 2 }),
  draw: (c, { s }) => mark(c, s, HIM + 16, -7),
}
/** Seconds for one line of writing. After three of them the sheet is full, and stays for a moment before the next. */
const WRITES = 1.2
export const writing = (t: number): Partial<Pose> => ({ x: 1, right: 3 - (Math.floor(t / WRITES) % 4) + (Math.floor(t * 6) % 2) * 0.6 })
/** The lines so far, each so many dots `long`, and where the pen is. */
export const lines = (c: Canvas, t: number, [x, y]: readonly [number, number], long: readonly [number, number, number], color: string, apart = 2): readonly [number, number] => {
  const [n, p] = [Math.floor(t / WRITES) % 4, (t % WRITES) / WRITES]
  const now = long.map((all, i) => (i < n ? all : i === n ? Math.ceil(all * p) : 0))
  now.forEach((wide, i) => c.rect(x, y + i * apart, wide, 1, color))
  const at = Math.min(n, 2)

  return [x + (now[at] ?? 0), y + at * apart]
}
/** What he is thinking: a round bubble 14 dots wide and 8 high, in which one dot after another turns up. Another small one leads to it from below its left side. */
export const bubble = (c: Canvas, t: number, x: number, y: number): void => {
  if (t > 0.1) c.rect(x, y + 9, 2, 2, PALE)
  if (t < 0.25) return
  for (const i of [0, 1, 2]) c.rect(x + i, y + 2 - i, 14 - 2 * i, 4 + 2 * i, PALE)
  for (let i = 0; i < 3; i++) if (t % 2.4 > 0.5 + i * 0.45) c.rect(x + 2 + i * 4, y + 3, 2, 2, INK)
}
/** Smoke or steam that goes up and a little to the left. */
export const puffs = (c: Canvas, t: number, [x, y]: readonly [number, number], high: number, color: string = PALE): void => {
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.9 + i / 3) % 1
    c.rect(x - 2 * Math.floor(p * 2), Math.round(y - p * high), 2, 2, p < 0.5 ? color : GRAY)
  }
}
/** Two hops of joy, the first of them after so many seconds. */
export const cheers = (from: number): Play => ({
  pose: t => {
    const [one, two] = [hop(t, from, 0.45, 5), hop(t, from + 0.7, 0.38, 3)]
    return { up: one.up + two.up, squash: one.squash + two.squash, x: 1 }
  },
  eyes: t => (t > from - 0.1 && t < from + 3.6 ? 'happy' : 'open'),
})

// ---- Now and then ----

/** Something he only does now and then, for that many seconds. What he needs for it comes up from below and goes back there. */
export type Bit = Play & { lasts: number }

/** Three things in the air at once. */
export const juggles = (color: string): Bit => ({
  lasts: 5,
  pose: t => ({ x: Math.sin(t * 6), left: 1 + Math.sin(t * 9), right: 1 - Math.sin(t * 9) }),
  eyes: t => (t > 3.4 ? 'happy' : 'open'),
  draw: (c, { t }) => {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i / 3) % 1
      c.rect(2 * Math.round((HIM - 2 + 14 * (i % 2 === 0 ? p : 1 - p)) / 2), Math.round(4 - 51 * p * (1 - p)), 2, 2, color)
    }
  },
})

const SITS = ['....pp..', 'pppppkyy', 'pppppp..', '..y.y...'], UP = ['pp....pp', '.pppppp.', '..pppp..'], DOWN = ['..pppp..', '.pppppp.', 'pp....pp']
/** Seconds it takes to get to him, and when it is off again. */
const COMES = 0.9, GOES = 4.1
/** Something with wings lands on his head, pecks at it and is off again. */
export const visit = (color: string): Bit => ({
  lasts: 5,
  pose: () => ({}),
  eyes: t => (t > COMES && t < GOES && t % 1.4 < 0.3 ? 'shut' : t > GOES ? 'happy' : 'open'),
  draw: (c, { t, him: { top } }) => {
    const isOn = t > COMES && t < GOES
    const x = track(t, [0, 36], [COMES, HIM + 2], [GOES, HIM + 2], [5, -14])
    const y = track(t, [0, -14], [COMES, top - 4], [GOES, top - 4], [5, -16])
    c.sprite(2 * Math.round(x / 2), Math.round(y) + (isOn && t % 1.4 < 0.15 ? 1 : 0), isOn ? SITS : Math.floor(t * 8) % 2 === 0 ? UP : DOWN, { p: color, k: INK, y: GOLD })
  },
})

// ---- A world ----

/** A small thing to hand over: rows of letters, each a color in `inks`. */
type Thing = { rows: readonly string[]; inks: Readonly<Record<string, string>> }
/**
 * A world with a life of its own. `from` is the same as for the others, `left` where in the picture it is, `apart` how many
 * columns each helper takes, `step` is called for every frame before `scene` draws it, and `leave` when another world takes its place.
 */
type Drawn = { bare: readonly Act[]; from: number; left: number; apart: number; step: (scene: Scene, isStill: boolean) => void; leave: () => void; scene: (c: Canvas, moment: Moment) => void; goal?: undefined }
export type World = Drawn | Acted
type Acted = {
  /** What he does in each act. When he waits for an answer, that is the same everywhere. */
  plays: Readonly<Record<Exclude<Act, 'ask'>, Play>>
  /** How he turns up, what he does if he thinks for long, and what he does when he is bored. */
  arrives: Bit
  broods: Bit
  bored: readonly Bit[]
  /** What a helper gets from him to start with. It flies, or if it `isLow` it goes along the ground. */
  sends: Thing & { isLow?: boolean }
  /** What a helper holds up when its work is done. */
  prize: Thing
  /** What goes on by itself while a command still runs in the background. */
  leftOn: (c: Canvas, s: number) => void
  /** Its left side, in dots. The helpers are to the left of that. */
  from: number
  /** How much further to the left something of his reaches, above the helpers. */
  wide?: number
  /** The acts in which his hands are empty. For any other he ducks first, and comes up with what he needs. */
  bare: readonly Act[]
  /** How many dots he has to duck to be out of sight. */
  ducks: number
  /** What he always wears here. Anywhere else it is another hat with each message. */
  hat?: Hat
  /** What he looks like here, if not as he always does. */
  skin?: Skin
  behind: (c: Canvas, moment: Moment) => void
  /** One of the helpers. Where he stands on the line itself, that hides the last two dots of it. */
  helper: Little
  /** Where he gets to when the work is done, unless that is already in `behind`. */
  goal?: (c: Canvas) => void
}

/** Seconds of rest before he is bored for the first time, and from one time to the next; and the same for thinking too long. */
const EVERY = 24, BORED = [8, EVERY] as const, BROODS = [6, 18] as const
/** Which time it is by now, and how many seconds ago that began. */
const turn = (t: number, [first, every]: readonly [number, number]): readonly [number, number] => [Math.floor((t - first) / every), (t - first) % every]

/** Something that only comes now and then, if it is time for that, and for how many seconds he has been at it. */
const bitOf = ({ arrives, broods, bored }: Acted, { act, isTired, seed, show, since, age }: Moment): { bit: Bit; t: number } | undefined => {
  const at = (bit: Bit | undefined, t: number): { bit: Bit; t: number } | undefined => (bit !== undefined && t >= 0 && t < bit.lasts ? { bit, t } : undefined)
  if (show === 'surprise' || show === 'yank') return undefined
  if (show !== undefined) return at(show === 'arrives' ? arrives : show === 'broods' ? broods : bored[show], age)
  if (act !== 'idle' && act !== 'think') return undefined
  if (since < arrives.lasts) return at(arrives, since)
  if (isTired) return undefined
  if (act === 'think') return at(broods, turn(age, BROODS)[1])
  const [n, t] = turn(age, BORED)

  // He falls asleep in the end
  return age + EVERY < ASLEEP ? at(bored[(n + seed) % bored.length], t) : undefined
}
/** What he does the rest of the time. The world goes by `seed` too, every other one, so this takes its turns over two. */
const playOf = ({ plays }: Acted, act: Act, { isTired, seed }: Scene): Play => (act === 'think' && isTired ? (Math.floor(seed / 2) % 2 === 0 ? party : collapsed) : act === 'ask' ? asks : plays[act])

/** Whether his hands are empty in this act. */
export const isBare = ({ bare }: World, act: Act): boolean => act === 'ask' || bare.includes(act)

/** The top left dot of the one at the desk, wherever he is just now. The first row that is wide enough is his head, as nothing else there has his color. */
export const headOf = (c: Canvas): Spot => {
  for (let y = 0; y < HEIGHT; y++) {
    const row = c.dots.slice(y * WIDTH + LEFT, (y + 1) * WIDTH)
    if (row.filter(dot => dot === CLAY).length >= 8) return [LEFT + row.indexOf(CLAY), y]
  }
  return [LEFT, c.dy + FLOOR - 10]
}
const drawSurprise = (c: Canvas, world: World, draw: Surprise['over'], t: number, head: Spot = [HIM, -10]): void => {
  const { dy } = c
  c.dy += 'scene' in world ? FLOOR : DECK
  draw?.(c, t, head)
  c.dy = dy
}
/** The helpers are behind him. Each comes up from the line once it has what he sends it, and goes back down when its work is over. */
const drawCrew = (c: Canvas, { from, helper, sends, prize }: Acted, { crew, s }: Moment): void => {
  const { dy } = c
  const ground = DECK + 2
  for (const { id, place, age, how, t } of crew) {
    const x = from - (RING + 2) * (place + 1)
    if (age > 0 && age < FLIES) {
      const p = age / FLIES
      const y = sends.isLow === true ? ground - 2 - sends.rows.length + (Math.floor(age * 5) % 2) : Math.round(3 + 5 * p - 40 * p * (1 - p))
      c.sprite(2 * Math.round((from - 2 + (x + 4 - from) * p) / 2), y, sends.rows, sends.inks)
    }
    const up = ease(age, FLIES - 0.15, FLIES + 0.3) * (how === undefined ? 1 : 1 - ease(t, STAYS - 0.4, STAYS))
    if (up === 0) continue
    c.dy = dy + Math.round(20 * (1 - up))
    helper(c, x, ground, id, s, { how, t })
    if (how === 'done') c.sprite(x + 2, ground - 13 - prize.rows.length - hopOf({ how, t }), prize.rows, prize.inks)
  }
  c.dy = dy
}

export const perform = (c: Canvas, world: World, moment: Moment): void => {
  const { act, was, age, s, seed, down, lift, sunk, land, surprise } = moment
  if ('scene' in world) {
    c.dx = world.left
    c.dy = TOP - lift
    c.floor = c.dy + FLOOR
    c.dy += Math.round(sunk * SINKS)
    world.scene(c, moment)
    c.dx = LEFT
    const head = headOf(c)
    if (act === 'ask') {
      c.dy = 0
      mark(c, s, head[0] - LEFT + 3, head[1] - 9)
    }
    if (surprise === undefined) return
    const { draw, over } = SURPRISES[moment.world]
    drawSurprise(c, world, draw, surprise)
    drawSurprise(c, world, over, surprise, [head[0] - c.dx, head[1] - c.dy - FLOOR])
    return
  }
  const now = bitOf(world, moment)
  const [play, t] = now === undefined ? [playOf(world, act, moment), age] : [now.bit, now.t]
  // Sideways by whole characters, or everything would smear
  const aside = 2 * Math.round((ease(land, 0, 1) * ROOM) / 2)
  c.dx = LEFT - aside
  c.dy = TOP - lift
  c.floor = c.dy + FLOOR
  c.dy += Math.round(sunk * SINKS) + FLOOR - DECK
  world.behind(c, moment)
  if (surprise !== undefined) drawSurprise(c, world, SURPRISES[moment.world].draw, surprise)

  const { dy } = c
  c.dy += down * world.ducks
  const isChanging = now === undefined && surprise === undefined && isBare(world, act) && isBare(world, was)
  const grip = surprise === undefined ? undefined : SURPRISES[moment.world].grabs?.(surprise)
  const wanted = { ...REST, ...(grip?.pose ?? play.pose(t, s)) }
  const pose = isChanging ? blend({ ...REST, ...playOf(world, was, moment).pose(age + 1, s) }, wanted, ease(age, 0, 0.25)) : wanted
  // He can't help but look
  if (surprise !== undefined && grip === undefined) wanted.x = -1
  c.dy += grip?.down ?? 0
  if (grip === undefined) play.under?.(c, t)
  const asked = grip?.eyes ?? play.eyes?.(t) ?? 'open'
  const him = clawd(c, HIM, DECK, grip?.hat ?? (play === party ? PARTY : world.hat ?? hatFor(seed, new Date().getMonth() === 11)), pose, asked === 'open' && s % 4.3 < 0.13 ? 'shut' : asked, grip?.skin ?? world.skin)
  if (surprise !== undefined && surprise < 1.2) c.letter(HIM + 5, him.top - 3, '!', LINE)
  if (now !== undefined && now.bit !== world.arrives) c.dy += Math.round(BELOW * (1 - ease(t, 0, 0.3) + ease(t, now.bit.lasts - 0.3, now.bit.lasts)))
  // Next to what he left running there is no room for anything else
  const isLeftOn = moment.desk?.shell === 'running' && (act === 'idle' || act === 'done') && now === undefined
  if (!isLeftOn && grip === undefined) play.draw?.(c, { t, s, him, seed })
  c.dy = dy
  if (surprise !== undefined) drawSurprise(c, world, SURPRISES[moment.world].over, surprise)
  if (isLeftOn) world.leftOn(c, s)

  drawCrew(c, world, moment)
  if (aside > 0 && world.goal !== undefined) {
    // It comes in from the edge while he moves over
    c.dx = LEFT + ROOM - 2 * aside
    world.goal(c)
    c.dx = LEFT - aside
  }
}
