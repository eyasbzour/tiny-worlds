import type { DeskAct, Doing, Scene, World } from '../types'
import { WORLDS } from './worlds'
import { SURPRISES } from './worlds/surprises'

// What `/world demo` shows: everything that can happen in a world, one after another.

export const START: Scene = { world: 'ship', act: 'idle', seed: 0, helpers: 0, storm: 0, isTired: false }
const AT_REST: Doing = { act: 'idle', computer: 0, task: null, helpers: [], born: 3 }

/** `ms` is how long it takes. */
export type Stop = Partial<Scene> & { label: string; ms: number }
type Told = readonly [label: string, seconds: number, scene: Partial<Scene>]

const stops = (world: World, told: readonly Told[]): readonly Stop[] => told.map(([label, seconds, scene]) => ({ world, label, ms: seconds * 1000, ...scene }))

const WORKS: readonly Told[] = [
  ['Turning up', 4, { show: 'arrives' }],
  ['Thinking', 5, { act: 'think' }],
  ['Overthinking', 6, { act: 'think', show: 'broods' }],
  ['Reading', 5, { act: 'read' }],
  ['Editing', 5, { act: 'edit' }],
  ['Running a command', 5, { act: 'command' }],
  ['Browsing the web', 6, { act: 'web' }],
  ['Two subagents', 6, { act: 'reply', desk: { ...AT_REST, helpers: [1, 2] } }],
  ['Done and failed', 4, { act: 'reply', desk: { ...AT_REST, cut: [{ id: 2, how: 'failed' }] } }],
  ['Failing commands', 5, { act: 'command', storm: 3 }],
  ['No connection', 5, { act: 'think', desk: { ...AT_REST, act: 'stuck' } }],
  ['Compacting', 5, { act: 'compact' }],
  ['Still running', 5, { desk: { ...AT_REST, shell: 'running' } }],
  ['Near the limit', 4, { act: 'think', isTired: true, seed: 0 }],
  ['Near the limit', 4, { act: 'think', isTired: true, seed: 2 }],
  ['Waiting for you', 5, { act: 'ask' }],
  ['Finished', 6, { act: 'done' }],
]
/** The desk has a story of its own, as one thing there leads to the next. Each stop goes on from what the one before it left. */
const DESK_STOPS: readonly (readonly [label: string, seconds: number, act: DeskAct, more?: Partial<Doing>, isTired?: true])[] = [
  ['Turning up', 6, 'idle'],
  ['A new message', 3, 'ponder', { computer: 0 }],
  ['Reading', 5, 'read', { task: 'read' }],
  ['Editing', 6, 'code', { task: 'code' }],
  ['Running a command', 8, 'command', { task: 'command', computer: 1 }],
  ['Browsing the web', 6, 'web', { task: 'web', computer: 2 }],
  ['Overthinking', 13, 'think', { silly: 2 }],
  ['Two subagents', 9, 'team', { computer: 3, silly: undefined, helpers: [1, 2], mail: [{ id: 1, way: 'out', to: 1, isJob: true }, { id: 2, way: 'out', to: 2, isJob: true }] }],
  ['Writing to them', 9, 'reply', { mail: [{ id: 3, way: 'out', to: 2 }, { id: 4, way: 'out', to: 1 }] }],
  ['Done and failed', 6, 'team', { helpers: [], cut: [{ id: 2, how: 'failed' }] }],
  ['A letter arrives', 9, 'think', { computer: 4, mail: [{ id: 5, way: 'in' }] }],
  ['No connection', 6, 'stuck', { mail: [] }],
  ['Compacting', 9, 'compact', { computer: 0 }],
  ['Waiting for you', 5, 'pause'],
  ['Finished', 5, 'done', { shell: 'running', isCompacted: true }],
  ['Still running', 10, 'idle'],
  ['Near the limit', 8, 'idle', {}, true],
]
const DESK_WORKS = DESK_STOPS.reduce<Told[]>((all, [label, seconds, act, more, isTired]) => [...all, [label, seconds, { ...(act === 'pause' && { act: 'ask' as const }), isTired: isTired === true, desk: { ...AT_REST, ...all.at(-1)?.[2].desk, ...more, act } }]], [])

export const tourOf = (world: World): readonly Stop[] => {
  const { [world]: its } = WORLDS
  const surprise: Told = ['Surprise', SURPRISES[world].lasts, { show: 'surprise' }]
  if (!('bored' in its)) return stops(world, [...DESK_WORKS, surprise, ['Yanked out', 5, { show: 'yank', isTired: true }]])

  return stops(world, [...WORKS, ...its.bored.map(({ lasts }, show): Told => ['Bored', lasts + 0.5, { show }]), surprise, ['Yanked out', 5, { show: 'yank' }]])
}
