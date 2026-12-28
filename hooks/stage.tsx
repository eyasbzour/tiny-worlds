import type { Beneath, ClientModule } from 'claude-code'

import type { Act, Scene, World } from '../types'
import { FRAME_MS } from './busy/motion'
import { Canvas, cells, COLUMNS, LEFT, LINE, ROWS } from './draw'
import type { Blocks, Run } from './draw'
import { FREE, GONE, HAS, shove, yank } from './hook'
import { DOZES } from './phone'
import { APP_COLUMNS, APP_ROWS, asInTerminal, tilesOf } from './tiles'
import type { Tiles } from './tiles'
import { WORLDS } from './worlds'
import { SURPRISES } from './worlds/surprises'
import { ASLEEP, FLIES, isBare, perform, ROOM, STAYS } from './worlds/play'
import type { Helper } from './worlds/play'

/** `blocks` is what the terminal's font has to draw him with, and `isApp` whether this is the desktop app and no terminal at all. Over a question, where the message box isn't there, the picture is `rows` high and ends above the line. */
type Props = Scene & { blocks: Blocks; isApp?: boolean; rows?: number }
/** Rows of characters for a terminal, or boxes for the app. */
type Picture = Run[][] | Tiles
/** How long he is pleased with a finished response, in seconds, before he rests. */
const PLEASED = 5
/** How long each act stays at least, in seconds, so that quick steps don't make him flicker. */
const LEAST = 1.2
/** Seconds he takes to duck out of sight, and to come up with something else in his hands. */
const DUCKS = 0.16
const RISES = 0.32
/** In one frame, how much of one world can go down to make way for the next, how much closer the goal can get, and how many dots the picture can go up or down. */
const SINKS = 0.1
const LANDS = 0.027
const DOTS = 2
/** For how many frames something has to be under the picture, or gone, before it moves. */
const SURE = 6
/** After how many seconds of rest the stage hook comes for him. He has been asleep for a moment by then. */
const YANKED = ASLEEP + 10
/** It only does so after one message in this many. After the others he sleeps on. */
const RARELY = 5
/** With fewer free rows than this he would lose his head, so then there is no picture. */
const LEAST_ROWS = 3

/**
 * `now` is the time in this life, in milliseconds, which goes on by one frame with every frame.
 * What is on show, since when, and what was before it. `ducksAt` is when he started to duck, while he does, and `hasDucked`
 * whether he comes up from there. `crew` is who is in the picture with him, `cameAt` when this world came up, `toldAt` when the message came, and `lift` how many dots it is above the
 * message box's line, on its way to its `place`. `world` goes down, by `sunk`, when it is another one's turn, and `land` is how
 * close the goal is. `yankAt` is when the hook set out to get him, `isGone` whether it did, `shoveAt` when it began to bring him back, and `calls` how often he had been asked for by then.
 */
type Life = { now: number; props: Props; act: Act; was: Act; actAt: number; ducksAt?: number; hasDucked: boolean; crew: Helper[]; cameAt: number; toldAt: number; lift: number; place: Place; world: World; sunk: number; land: number; yankAt?: number; isGone: boolean; shoveAt?: number; calls: number }
/** Kept here, so that he goes on where he was after something else had the screen. */
let life: Life | undefined
const started = new WeakSet<object>()

const towards = (from: number, to: number, step: number): number => from + Math.max(-step, Math.min(step, to - from))

/** How many rows of characters the picture has. For the app it is made as for a terminal with room for all of it. */
const rowsOf = ({ isApp, rows: own }: Props, rows: number): number => (isApp === true ? ROWS : own !== undefined ? own + 1 : rows)

/** What he is to act out. Without a connection, nothing else matters. */
const actOf = ({ act, desk }: Props): Act => (desk?.act === 'stuck' ? 'stuck' : act)

/** Has the hook bring him, straight to where he is wanted by now. */
const comes = (life: Life): void => {
  const { now, props, world } = life
  const { [world]: before } = WORLDS
  if (world !== props.world && 'leave' in before) before.leave()
  const act = props.act === 'done' ? 'idle' : actOf(props)
  delete life.yankAt
  delete life.ducksAt
  // He has turned up already, so he doesn't do that once more
  Object.assign(life, { isGone: false, shoveAt: now, calls: props.calls ?? 0, world: props.world, sunk: 0, land: 0, crew: [], act, was: act, actAt: now, hasDucked: false, cameAt: now - 99_000 })
}
/** Whether there is any reason for him to be there. */
const isWanted = ({ props, calls }: Life): boolean =>
  (props.act !== 'idle' && props.act !== 'done') || actOf(props) === 'stuck' || props.label !== undefined || (props.desk?.helpers.length ?? props.helpers) > 0 || props.desk?.shell === 'running' || (props.calls ?? 0) !== calls
/** Now and then, once he has slept for a while, the hook comes for him, and with the next work it brings him back. */
const goes = (life: Life, isStill: boolean): void => {
  const { now, props, act, actAt, yankAt, crew } = life
  if (yankAt !== undefined) {
    const t = (now - yankAt) / 1000
    // It lets go if it doesn't have him yet, and otherwise there is no stopping it
    if (t < HAS && isWanted(life)) delete life.yankAt
    if (t < GONE) return
    delete life.yankAt
    life.isGone = true
  }
  if (life.isGone) {
    if (isWanted(life)) comes(life)
    return
  }
  // Whoever asks for him wakes him
  if ((props.calls ?? 0) !== life.calls) Object.assign(life, { calls: props.calls ?? 0, ...(act === 'idle' && { actAt: now }) })
  else if (!isStill && act === 'idle' && crew.length === 0 && props.seed % RARELY === RARELY - 1 && !isWanted(life) && (now - actAt) / 1000 > YANKED) life.yankAt = now
}

/** Goes on to the act that Claude is in by now, once the one on show has had its time. */
const follow = (life: Life): void => {
  const { now, act, props, actAt, ducksAt } = life
  if (life.isGone || life.yankAt !== undefined) return
  const shown = (now - actAt) / 1000
  // He is only pleased for so long, and then rests until there is something else
  const isRested = props.act === 'done' && (act === 'idle' || (act === 'done' && shown > PLEASED))
  const wanted = isRested ? 'idle' : actOf(props)
  const hasDucked = ducksAt !== undefined && (now - ducksAt) / 1000 >= DUCKS
  if (ducksAt !== undefined && !hasDucked) return
  // Nothing holds him back from resting
  if (!hasDucked && (wanted === act || (shown < LEAST && act !== 'idle' && wanted !== 'idle'))) return
  if (!hasDucked && !(isBare(WORLDS[life.world], act) && isBare(WORLDS[life.world], wanted))) {
    life.ducksAt = now
    return
  }
  delete life.ducksAt
  Object.assign(life, { was: act, act: wanted, actAt: now, hasDucked })
}

/** The places there are for helpers, from him outward, and how many seconds later than the one before it each gets to know what to do. */
const PLACES = [0, 1, 2], LATER = 0.45
/** Who works for him now, a frame later. One that is done stays for a moment, to show how it went. */
const crewAfter = (crew: readonly Helper[], { desk, helpers }: Props): Helper[] => {
  const dt = FRAME_MS / 1000
  const ids = desk?.helpers ?? Array.from({ length: helpers }, (_, i) => i + 1)
  const howOf = (id: number): 'failed' | 'done' => (desk?.cut?.some(one => one.id === id) === true ? 'failed' : 'done')
  const now = crew.flatMap((one): Helper[] => {
    const age = one.age + dt
    if (ids.includes(one.id)) return [{ id: one.id, place: one.place, age, t: 0 }]
    // Nobody has seen one that was over before it came up
    return one.t < STAYS && age > FLIES ? [{ ...one, age, how: one.how ?? howOf(one.id), t: one.t + dt }] : []
  })
  for (const id of ids) {
    if (now.some(one => one.id === id)) continue
    const place = PLACES.find(i => !now.some(one => one.place === i))
    if (place === undefined) break
    now.push({ id, place, age: Math.min(0, ...now.map(({ age }) => age - LATER)), t: 0 })
  }

  return now
}

/** How many free rows he needs for himself, his hat and a thought. */
const ENOUGH = 6
/** How much of a row something may stick into without being in the way. The app measures in parts of one. */
const SLIVER = 0.25
/** How far something of this world reaches to the left of `from`. */
const wideOf = (world: World): number => {
  const its = WORLDS[world]

  return ('wide' in its ? its.wide : undefined) ?? 0
}
/** Where he can stand: `rise` rows above the message box's line, with so many free rows above that. */
type Place = { rise: number; free: number }
/**
 * The picture is cut wherever Claude Code has something of its own above the message box, such as a notice or queued messages.
 * So he stands on the lowest of those with enough room above it, or else on the one with the most.
 */
const placeOver = (beneath: readonly Beneath[], rows: number, { crew, land, world }: Life): Place => {
  const its = WORLDS[world]
  const places = Math.max(0, ...crew.map(({ place }) => place + 1))
  const from = (LEFT + its.from) / 2 - Math.max(places * ('apart' in its ? its.apart : 6), (land > 0 ? ROOM / 2 : 0) + wideOf(world) / 2)
  const taken = new Set<number>()
  for (const { kind, x, y, columns, rows: high } of beneath) if (kind === 'interface' && x + columns > from) for (let row = Math.floor(y + SLIVER); row < y + high - SLIVER; row++) taken.add(row)
  const last = rows - 1
  let best: Place = { rise: 0, free: 0 }
  for (let row = last; row > 0 && best.free < ENOUGH; row--) {
    if (row !== last && !taken.has(row)) continue
    let free = 0
    while (free < row && !taken.has(row - free - 1)) free++
    if (free > best.free) best = { rise: last - row, free }
  }

  return best
}

/** How many seconds after the message was sent someone comes by. */
const COMES = 5
/** For how many seconds someone has been there, if someone is. Helpers would be in the way, and in the tour they come when it is their turn. */
const surpriseAt = ({ seed, visitAt, show, label }: Props, world: World, crew: number, age: number, told: number): number | undefined => {
  const t = show === 'surprise' ? age : label === undefined && crew === 0 && seed === visitAt ? told - COMES : -1

  return t >= 0 && t < SURPRISES[world].lasts ? t : undefined
}

const paint = ({ now, props, act, was, actAt, ducksAt, hasDucked, crew, cameAt, toldAt, lift, place: { rise, free }, world, sunk, land, yankAt, isGone, shoveAt }: Life, rows: number, isStill: boolean): Picture => {
  const canvas = new Canvas()
  if (free >= LEAST_ROWS && !isGone) {
    const since = (now - actAt) / 1000
    const yanked = props.show === 'yank' ? since - DOZES : yankAt !== undefined ? (now - yankAt) / 1000 : undefined
    // It wakes him when it has him. In the tour he is asleep right away.
    const age = yanked === undefined ? since : yanked >= HAS ? 1 : props.show === 'yank' ? ASLEEP + 1 + since : since
    const p = Math.min(1, age / RISES) - 1
    const surprise = surpriseAt(props, world, crew.length, age, (now - toldAt) / 1000)
    // Down faster and faster, and up a little too far
    const down = ducksAt !== undefined ? Math.min(1, (now - ducksAt) / 1000 / DUCKS) ** 2 : hasDucked ? -(2.4 * p ** 3 + 1.4 * p ** 2) : 0
    perform(canvas, WORLDS[world], { ...props, ...(isStill ? { act, was: act, age: 1.5, s: 1, since: 99, down: 0, crew: crew.map(one => ({ ...one, age: 9 })), lift: rise * 4, sunk: 0, land: Math.round(land) } : { act, was, age, s: now / 1000, since: (now - cameAt) / 1000, ...(surprise !== undefined && { surprise }), down, crew, lift, sunk, land }) })
    if (!isStill && yanked !== undefined) yank(canvas, yanked)
    else if (!isStill && shoveAt !== undefined && now - shoveAt < FREE * 1000) shove(canvas, (now - shoveAt) / 1000)
    const { label } = props
    // Above the helpers, with spaces that don't let the chat through. Never off the edge, where its first letters would be lost.
    if (label !== undefined) {
      const x = Math.max(WORLDS[world].from - wideOf(world) - 2 - (label.length + 1) * 2, -canvas.dx - 2)
      ;[...` ${label} `].forEach((text, i) => canvas.letter(x + i * 2, -4, text === ' ' ? '\u00a0' : text, LINE))
    }
    // Nothing on the other side of whatever is above him
    canvas.keep(ROWS - 1 - rise - free)
  }

  if (props.isApp === true) return tilesOf(canvas)
  const all = cells(canvas, props.blocks ?? 'quarters', rows)

  return props.rows === undefined ? all : all.slice(0, -1)
}

const Stage: ClientModule<Props, Picture> = (given, surface) => {
  // While the mod is being updated, this may still hear from the version before, which knew other worlds or none. If it fails even once, it is gone for the session.
  const props = { ...given, world: Object.hasOwn(WORLDS, given.world) ? given.world : 'ship' }
  const { Box, Text } = surface.elements
  // One that turns up after the end of a response has missed it
  const act = props.act === 'done' && props.label === undefined ? 'idle' : actOf(props)
  life ??= { now: 0, props, act, was: act, actAt: 0, hasDucked: false, crew: [], cameAt: 0, toldAt: 0, lift: 0, place: { rise: 0, free: rowsOf(props, surface.rows) - 1 }, world: props.world, sunk: 0, land: 0, isGone: false, calls: props.calls ?? 0 }
  // A new message is a new trip, also when the last one ended the way this one starts
  if (props.seed !== life.props.seed && life.act === 'done') Object.assign(life, { act: 'idle', actAt: life.now - LEAST * 1000 })
  // In the tour, something that only comes now and then starts right away
  const wasYanked = life.props.show === 'yank' && (life.now - life.actAt) / 1000 > DOZES + HAS
  if (props.show !== life.props.show) {
    delete life.ducksAt
    Object.assign(life, { act, was: act, actAt: life.now, hasDucked: false })
  }
  if (props.seed !== life.props.seed) life.toldAt = life.now
  life.props = props
  if (wasYanked && props.show !== 'yank') comes(life)
  follow(life)

  if (!started.has(surface)) {
    started.add(surface)
    const its = life
    let [drawn, unlike] = ['', 0]
    surface.every(FRAME_MS, () => {
      its.now += FRAME_MS
      const rows = rowsOf(its.props, surface.rows)
      const place = placeOver(its.props.isApp === true ? surface.beneath.map(asInTerminal) : surface.beneath, rows, its)
      unlike = place.rise === its.place.rise && place.free === its.place.free ? 0 : unlike + 1
      if (unlike >= SURE) its.place = place
      if (!surface.isWindowFocused) return
      goes(its, surface.isMotionReduced)
      follow(its)
      // With nobody there, nothing goes on
      if (its.isGone) {
        if (drawn !== '') surface.setState([])
        drawn = ''
        return
      }
      its.crew = crewAfter(its.crew, its.props)
      // The old world goes down behind the line, and the new one comes up from there
      its.sunk = towards(its.sunk, its.world === its.props.world || its.yankAt !== undefined ? 0 : 1, SINKS)
      const { [its.world]: before } = WORLDS
      if (its.sunk === 1) {
        if ('leave' in before) before.leave()
        Object.assign(its, { world: its.props.world, land: 0, cameAt: its.now })
      }
      const { [its.world]: here } = WORLDS
      if ('step' in here) here.step(its.props, surface.isMotionReduced)
      // He gets there when the work is done, and stays until there is more of it
      const isThere = WORLDS[its.world].goal !== undefined && its.crew.length === 0 && (its.act === 'done' || (its.act === 'idle' && its.land > 0))
      its.land = towards(its.land, isThere ? 1 : 0, LANDS)
      its.lift = towards(its.lift, its.place.rise * 4, DOTS)
      const picture = paint(its, rows, surface.isMotionReduced)
      const key = JSON.stringify(picture)
      if (key === drawn) return
      drawn = key
      surface.setState(picture)
    })
  }

  // Wherever nothing is drawn, the chat shows
  const picture = surface.state ?? []
  if ('tiles' in picture) {
    return (
      <Box width={APP_COLUMNS} height={APP_ROWS}>
        {picture.tiles.map(([left, top, width, height, color]) => (
          <Box position="absolute" left={left} top={top} width={width} height={height} backgroundColor={color} />
        ))}
        {picture.words.map(({ left, top, text, color }) => (
          <Box position="absolute" left={left} top={top}>
            <Text color={color}>{text}</Text>
          </Box>
        ))}
      </Box>
    )
  }
  const rows = picture.map(row => row.map(({ text, ...colors }) => <Text {...colors}>{text}</Text>))
  // Over a question Claude Code allows no sizes, and only a few rows, where every text that is not in another one counts as a row
  if (props.rows !== undefined) {
    return (
      <Box flexDirection="column">
        {rows.map(row => (
          <Text>{row}</Text>
        ))}
      </Box>
    )
  }
  return (
    <Box flexDirection="column" width={COLUMNS}>
      {rows.map(row => (
        <Box height={1}>{row}</Box>
      ))}
    </Box>
  )
}

export default Stage
