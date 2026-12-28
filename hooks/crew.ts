import type { Act, Cut, DeskAct, Doing, Mail, OwnWork, Shell } from '../types'
import { COMPUTERS } from './busy/pixels'
import { maybeSilly } from './busy/thoughts'

/** What the Clawd at the desk is told: who works for him, what they write to each other, and what runs in the background. Nothing here reads what anyone says. */

const OWN: Partial<Record<Act, OwnWork>> = { edit: 'code', read: 'read', command: 'command', web: 'web', reply: 'reply' }
const CUT: Readonly<Record<string, Cut>> = { error: 'failed', refusal: 'failed', aborted: 'stopped' }
/** How many of the latest messages, and of the latest agents that didn't finish, he is told about. */
const KEPT = 8
/** One failed request is often put right by the next, so he only minds the second in a row. */
const HICCUPS = 2

let doing: Doing = { act: 'idle', task: null, computer: 0, helpers: [], born: 1 }
const numbers = new Map<string, number>()
const working = new Set<string>()
const shells = new Set<string>()
/** Those that ended before it was known who started them. */
const gone = new Set<string>()
/** Whether he has sat down in this response, whether only his agents are at work, whether the last response was cut short, and how many requests in a row have failed. */
let [isAtDesk, isWaiting, wasCut, misses] = [false, false, false, 0]
/** Whether the next response answers a letter from another session. */
let hasLetter = false

const note = (what: Partial<Doing>): void => void (doing = { ...doing, ...what })
const numberOf = (id: string): number => {
  const number = numbers.get(id) ?? doing.born
  if (!numbers.has(id)) note({ born: number + 1 })
  numbers.set(id, number)

  return number
}
const post = (mail: Omit<Mail, 'id'>): void => {
  note({ mail: [...(doing.mail ?? []), { id: (doing.mail?.at(-1)?.id ?? 0) + 1, ...mail }].slice(-KEPT) })
  isAtDesk = true
}
const deskAct = (act: Act): DeskAct => {
  if (act === 'compact') return 'compact'
  if (act === 'ask') return 'pause'
  if (misses >= HICCUPS) return 'stuck'
  if (working.size > 0 && (isWaiting || act === 'done' || act === 'idle')) return 'team'
  if (act === 'idle') return wasCut && isAtDesk ? 'pause' : 'idle'

  return act === 'think' ? (isAtDesk ? 'think' : 'ponder') : (OWN[act] ?? 'done')
}

/** All of it, now that Claude is at this. */
export const deskFor = (act: Act): Doing => {
  const now = deskAct(act)
  const task = OWN[act]
  if (task !== undefined || now === 'team' || now === 'stuck') isAtDesk = true
  if (now !== doing.act) note({ silly: now === 'think' || now === 'ponder' ? maybeSilly(now) : undefined })
  note({ act: now, ...(task !== undefined && { task }), helpers: [...working].map(numberOf) })

  return doing
}
/** After a reload the numbers go on from where they were. Who works is heard of again. */
export const resume = (last: Doing | undefined): void => {
  if (last !== undefined) doing = { ...last, act: 'idle', helpers: [], silly: undefined }
}
export const sitsDown = (): void => {
  ;[isWaiting, wasCut, misses] = [false, false, 0]
  // One computer for the whole response, never the last one, but he stays where he is while anyone works for him
  isAtDesk = working.size > 0
  if (!isAtDesk) note({ computer: (doing.computer + 1 + Math.floor(Math.random() * (COMPUTERS - 1))) % COMPUTERS })
  if (hasLetter) post({ way: 'in' })
  hasLetter = false
}
export const getsUp = (reason: string): void => {
  ;[isWaiting, wasCut, misses] = [false, reason !== 'answer', 0]
  if (reason === 'refusal') note({ refusals: (doing.refusals ?? 0) + 1 })
}
/** An agent begins to work. If it is Claude who started it, its job comes by paper plane. */
export const joins = (id: string, isHis: boolean): void => {
  if (gone.delete(id)) return
  const isNew = !numbers.has(id)
  const to = numberOf(id)
  working.add(id)
  note({ cut: (doing.cut ?? []).filter(one => one.id !== to) })
  if (isNew && isHis) post({ way: 'out', to, isJob: true })
}
export const leaves = (id: string, reason: string): void => {
  if (!working.delete(id)) return void gone.add(id)
  const how = CUT[reason]
  if (how !== undefined) note({ cut: [...(doing.cut ?? []), { id: numberOf(id), how }].slice(-KEPT) })
}
export const helpersNow = (): number => working.size
/** A message of his has gone out: to one of his agents, or else to another session. */
export const writes = (id: string | undefined): void => post({ way: 'out', ...(id !== undefined && { to: numberOf(id) }) })
export const gets = (): void => void (hasLetter = true)
export const waits = (isSo: boolean): void => void (isWaiting = isSo)
export const compacted = (isCompacted: boolean): void => note({ isCompacted })
/** Whether that changed what he does. */
export const missed = (isSo: boolean): boolean => {
  const before = misses >= HICCUPS
  misses = isSo ? misses + 1 : 0

  return before !== misses >= HICCUPS
}
export const leavesRunning = (id: string): void => {
  shells.add(id)
  note({ shell: 'running' })
}
/** Whether he had left it running. Only the last one shows how it went. */
export const ends = (id: string, how: Exclude<Shell, 'running'>): boolean => {
  if (!shells.delete(id)) return false
  if (shells.size === 0) note({ shell: how })

  return true
}
/** Those that are no longer among the ones still running ended without a word. */
export const stillRuns = (ids: readonly string[]): boolean => [...shells].filter(id => !ids.includes(id)).map(id => ends(id, 'stopped')).length > 0
