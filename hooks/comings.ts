import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Phone, Scene } from '../types'
import { IN_MS, lastsOf, OUT_MS } from './phone'
import { WORLDS } from './worlds'

// On a phone he takes up room, so he is only there while there is work. After that he is pleased, gets bored, dozes off, and a stage hook gets him out of the way.

const phone = atom({ plugin: 'tiny-worlds', key: 'phone' } as const, null)

/** How long he is pleased with a finished response, how long each act stays at least, and when after a message someone comes by, in milliseconds. */
const PLEASED = 6000, LEAST = 1500, COMES = 5000

let phase: 'gone' | 'comes' | 'works' | 'visited' | 'leaves' = 'gone'
/** Goes up when what was to come next no longer is. */
let cue = 0
/** Whether what is on show has to stay for a moment yet, and whether there is something else to show by then. */
let [isHeld, isLate] = [false, false]
let latest: Scene | undefined
let isOnQuestion = false

const isBusy = ({ act }: Scene): boolean => act !== 'idle' && act !== 'done'
function put($: EngineInterface, next: Phone | null): void {
  void update($, phone, () => next).catch(() => undefined)
}
function later($: EngineInterface, ms: number, then: () => void): void {
  const mine = ++cue
  $.clock.after(ms, () => {
    if (mine === cue) then()
  })
}

function yank($: EngineInterface, scene: Scene): void {
  put($, { scene, way: 'out' })
  later($, OUT_MS, () => {
    phase = 'gone'
    put($, null)
  })
}
/** The end of the work, from where he is pleased, or bored right away if there is nothing to be pleased about. */
function leave($: EngineInterface, scene: Scene): void {
  phase = 'leaves'
  const { [scene.world]: world } = WORLDS
  const its: Scene = { ...scene, act: 'idle', helpers: 0, desk: undefined }
  const bored: Scene = 'bored' in world ? { ...its, show: scene.seed % world.bored.length } : its
  const bore = (): void => {
    put($, { scene: bored })
    later($, lastsOf(bored) * 1000, () => yank($, its))
  }
  if (scene.act !== 'done') return bore()
  put($, { scene })
  later($, PLEASED, bore)
}
function work($: EngineInterface, scene: Scene): void {
  phase = 'works'
  if (isHeld) {
    isLate = true
    return
  }
  put($, { scene, ...(isOnQuestion && { isOnQuestion }) })
  isHeld = true
  $.clock.after(LEAST, () => {
    isHeld = false
    if (isLate && phase === 'works' && latest !== undefined) work($, latest)
    isLate = false
  })
}

/** Hears of every change, and shows it when it is time. */
export function follow($: EngineInterface, scene: Scene, onQuestion = isOnQuestion): void {
  latest = scene
  isOnQuestion = onQuestion && scene.act === 'ask'
  if (!isBusy(scene)) {
    if (phase === 'works' || phase === 'visited') leave($, scene)
    return
  }
  if (phase === 'comes' || (phase === 'visited' && scene.act !== 'ask')) return
  if (phase !== 'gone') {
    // Whatever he was about to do can wait
    if (phase !== 'works') cue++
    return work($, scene)
  }
  phase = 'comes'
  put($, { scene, way: 'in' })
  later($, IN_MS, () => {
    phase = 'works'
    if (latest !== undefined) follow($, latest)
  })
}

/** Someone comes by a while after this message. Helpers would be in the way. */
export function expect($: EngineInterface, { seed }: Scene): void {
  $.clock.after(COMES, () => {
    if (phase !== 'works' || latest === undefined || latest.seed !== seed || latest.act === 'ask' || (latest.desk?.helpers.length ?? latest.helpers) > 0) return
    phase = 'visited'
    const scene: Scene = { ...latest, show: 'surprise' }
    put($, { scene })
    later($, lastsOf(scene) * 1000, () => {
      phase = 'works'
      if (latest !== undefined) follow($, latest)
    })
  })
}

/** Shows him for a moment although there is nothing to do, so that one sees what was chosen. */
export function peek($: EngineInterface, scene: Scene): void {
  if (!isBusy(scene)) leave($, { ...scene, act: 'idle' })
  else follow($, scene)
}

/** From the start, after a reload. */
export function reset($: EngineInterface): void {
  phase = 'gone'
  cue++
  ;[isHeld, isLate, latest, isOnQuestion] = [false, false, undefined, false]
  void read($, phone).then(was => was !== null && put($, null)).catch(() => undefined)
}
