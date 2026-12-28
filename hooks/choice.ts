import type { Choice, Scene, World } from '../types'
import { WORLDS } from './worlds'

export const NAMES = Object.keys(WORLDS) as World[]
export const isWorld = (name: unknown): name is World => typeof name === 'string' && Object.hasOwn(WORLDS, name)
const onOf = ({ off }: Choice): World[] => NAMES.filter(name => !off.includes(name))

const worldsIn = (kept: unknown, key: 'off' | 'order'): World[] => {
  const its = typeof kept === 'object' && kept !== null ? (kept as Record<string, unknown>)[key] : undefined
  return Array.isArray(its) ? its.filter(isWorld) : []
}
/** What new sessions start with, from what was kept. Worlds that this version doesn't know are left out. Before 0.18.0 there was a `pin`, and before 0.17.0 the worlds that were off, in `choice`. */
export const startOf = (saved: unknown, pin: unknown, choice: unknown): Choice => {
  const isOld = typeof saved !== 'object' || saved === null
  const off = worldsIn(isOld ? choice : saved, 'off')
  return { off: NAMES.every(name => off.includes(name)) ? [] : off, order: isOld ? (isWorld(pin) ? [pin] : []) : worldsIn(saved, 'order') }
}

/** Where he is next: the next one in the order, or else any that is on, but not the same twice in a row. */
export const worldFor = ({ world, place = 0 }: Pick<Scene, 'world' | 'place'>, choice: Choice): World => {
  const { order } = choice
  if (order.length > 0) return order[place % order.length] ?? world
  const on = onOf(choice)
  const others = on.filter(name => name !== world)
  return others[Math.floor(Math.random() * others.length)] ?? on[0] ?? world
}

/** The choice in words. */
export const tell = (choice: Choice): string => {
  const { off, order } = choice
  const on = onOf(choice)
  const now =
    order.length === 1 ? `Staying in this session: ${order[0]}. Type /world for another one, or /world random to mix them.`
    : order.length > 1 ? `In this session in this order, one per message: ${order.join(', ')}.`
    : on.length === 1 ? `Only ${on[0]} is on.`
    : `Mixed at random, one per message: ${on.join(', ')}.`
  return off.length > 0 ? `${now} Off: ${off.join(', ')}.` : now
}

/** What new sessions start with, in words, or nothing if that is any world at all. */
export const tellSaved = ({ off, order }: Choice): string => {
  const how = order.length === 1 ? `stay on ${order[0]}` : order.length > 1 ? `go through ${order.join(', ')}` : off.length > 0 ? 'mix the worlds' : ''
  return how === '' ? '' : ` New sessions ${how}${off.length > 0 ? `, with ${off.join(', ')} off` : ''}.`
}

/** All the worlds, with where he is now and which are off, and then how they come. */
export const list = (choice: Choice, now: World): string => {
  const { off, order } = choice
  const marked = NAMES.map(name => `${name}${name === now ? ' (now)' : ''}${off.includes(name) ? ' (off)' : ''}`)
  const isMixed = order.length === 0 && onOf(choice).length > 1
  return `${marked.join(', ')}.\n${isMixed ? 'Mixed at random, one per message.' : tell(choice).replace(/ Off: .*/, '')}`
}

/** What becomes of the choice with what was typed after `/world`, or why nothing does. `now` is the world he is in. */
export const choose = (was: Choice, words: readonly string[], now: World): Choice | string => {
  const [first] = words
  // Any other one that is on, to stay in
  if (first === undefined) return { ...was, order: [worldFor({ world: now }, { ...was, order: [] })] }
  if (words.length === 1 && (first === 'random' || first === 'unpin')) return { ...was, order: [] }
  if (words.length === 1 && first === 'pin') return choose(was, ['pin', now], now)
  if (words.length === 1 && isWorld(first)) return choose(was, ['pin', first], now)
  if (words.every(isWorld)) return `To go through these in turn, type /world order ${words.join(' ')}`
  if (!/^(on|off|only|order|pin)$/.test(first)) return `There is no "${first}". The worlds are ${NAMES.join(', ')}.`

  const typed = words.slice(1).flatMap(word => (word === 'all' ? NAMES : [word]))
  const strange = typed.filter(word => !isWorld(word))
  if (strange.length > 0) return `There is no world called ${strange.join(' or ')}. There are ${NAMES.join(', ')}.`
  const names = typed.filter(isWorld)
  if (names.length === 0) return `Which ones? For example: /world ${first} ship farm`

  if (first === 'pin' && names.length > 1) return `Only one can be pinned. To go through these in turn, type /world order ${names.join(' ')}`
  if (first === 'on') return { ...was, off: was.off.filter(name => !names.includes(name)) }
  if (first === 'only') return { off: NAMES.filter(name => !names.includes(name)), order: [] }
  if (first === 'off') {
    const off = NAMES.filter(name => was.off.includes(name) || names.includes(name))
    return off.length === NAMES.length ? 'One of them has to stay on. To hide him altogether, type /world off.' : { off, order: was.order.filter(name => !names.includes(name)) }
  }
  return { ...was, order: names }
}
