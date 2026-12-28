import type { Act, DeskAct, Doing, Scene } from '../../types'
import { nextArrival } from '../busy/arrivals'
import { begin, betweenOf, dropOf, FRAMES_PER_TICK, hear, idleOf, move, stillOf, tick, timeOf } from '../busy/motion'
import type { Live } from '../busy/motion'
import { CLAY, INK } from '../busy/pixels'
import type { Part } from '../busy/pixels'
import { deliver } from '../busy/post'
import { frame, HELPER_WIDTH, LEFT } from '../busy/scenes'
import { NIGHTCAP, NOBODY } from '../busy/wardrobe'
import type { Canvas } from '../draw'
import type { World } from './play'

// Clawd at his computer. It is busy-clawd's own (see LICENSE-busy-clawd.txt), all that is in `../busy`, and here it gets to our canvas.

/** How many helpers there is room for beside him. Everyone has a bar on his screen. */
const ROOM = 2
/** A moment that says it all, for when nothing may move. */
const STILL = 18

const ACTS: Readonly<Record<Act, DeskAct>> = { think: 'think', read: 'read', edit: 'code', command: 'command', web: 'web', reply: 'reply', compact: 'compact', ask: 'pause', done: 'done', idle: 'idle', stuck: 'stuck' }

let live: Live | undefined
let last: Scene | undefined
let frames = 0
let isStill = false

const doingOf = ({ desk, act, isTired }: Scene): Doing => {
  const doing: Doing = desk ?? { act: ACTS[act], task: null, computer: 0, helpers: [], born: 0 }

  return isTired && doing.act === 'idle' ? { ...doing, act: 'spent' } : doing
}

/** Puts it on the canvas, its upper left corner at `x` and `y`. Whatever is a pixel or more is never lost, such as an eye that is shut. */
const lay = (c: Canvas, x: number, y: number, parts: readonly Part[]): void => {
  const isEye = (part?: Part): boolean => part?.[4] === INK && part[2] === 2 && part[3] === 4
  const isPeak = ([px, py, w, h, color]: Part, others: readonly (Part | undefined)[]): boolean =>
    others.every((one, i) => one?.[4] === INK && color === INK && one[2] === w && one[0] === px + (i * 2 - 1) * w && one[1] === py + h)
  // His head goes to whole dots, and what is on his face by just as much, or his eyes would shift in it as he moves
  let head: Part | undefined
  const onFace = (part: Part): Part => {
    const [px, py, w, h, color] = part
    if (color === CLAY && w === 24) head = part
    if (head === undefined || color !== INK || w > 4 || h > 4 || px < head[0] || px + w > head[0] + 24 || py < head[1] || py + h > head[1] + head[3]) return part
    return [px + 2 * Math.round(head[0] / 2) - head[0], py + 2 * Math.round(head[1] / 2) - head[1], w, h, color]
  }
  parts.map(onFace).forEach((part, i, parts) => {
    const [px, py, w, h, color] = part
    const [before, after] = [parts[i - 1], parts[i + 1]]
    let [left, right] = [Math.round(px / 2), Math.round((px + w) / 2)]
    let [top, bottom] = [Math.round(py / 2), Math.round((py + h) / 2)]
    if (w >= 1) right = Math.max(right, left + 1)
    if (h >= 1) bottom = Math.max(bottom, top + 1)
    // Halfway between two dots each eye goes toward the other, or one of them would end up on the edge of his face
    if (isEye(part) && isEye(before) && before?.[1] === py) [left, right] = [Math.ceil((px - 1) / 2), Math.ceil((px + 1) / 2)]
    // The middle of a smiling eye is higher than what is to either side of it, however it falls on the dots
    if (isPeak(part, [before, after])) [top, bottom] = [Math.round((py + h) / 2) - 1, Math.round((py + h) / 2)]
    if (right > left && bottom > top) c.rect(x + left, y + top, right - left, bottom - top, color)
  })
}

/** Where his own space begins, in dots. */
const HIS = LEFT / 2 + (ROOM * HELPER_WIDTH) / 2

export const desk: World = {
  // What he is at, he finishes and changes by himself
  bare: Object.keys(ACTS) as Act[],
  left: HIS,
  from: 0,
  apart: 9,
  leave: () => void (live = undefined),
  step: (scene, isNowStill) => {
    isStill = isNowStill
    // A tour is a story of its own, with other agents
    const isElsewhere = scene.trip !== last?.trip
    if (isElsewhere) live = undefined
    const doing = doingOf(scene)
    const everyone = { ...NOBODY, him: scene.isTired ? NIGHTCAP : {} }
    // He turns up in one of his nine ways if there is nothing to do yet
    if (live === undefined) live = begin(doing, everyone, doing.act === 'idle' && !isStill ? nextArrival(undefined) : undefined, ROOM)
    else if (scene !== last) {
      live.wants = everyone
      hear(live, doing)
    }
    last = scene
    frames = (frames + 1) % FRAMES_PER_TICK
    if (frames === 0) tick(live, !isStill, ROOM)
    deliver(live, ROOM, isStill)
    move(live, ROOM, isStill)
  },
  scene: c => {
    if (live === undefined) return
    const { scene, computer, shown, helpers, most, lids } = live
    const crew = { helpers: isStill ? helpers.map(helper => ({ ...helper, age: 60, isBlinking: false })) : helpers, room: ROOM, most }
    const what = isStill && shown !== undefined ? { ...shown, t: STILL } : shown
    lay(c, -HIS, -8, frame(scene, isStill ? STILL : timeOf(live), computer, what, crew, dropOf(live), isStill ? undefined : idleOf(live), !isStill && lids.shut > 0, isStill ? stillOf(live) : betweenOf(live)))
  },
}
