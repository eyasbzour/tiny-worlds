import type { Everyone, Look } from '../../types'
import { BLUE, dressed, edge, paint, PAPER, r } from './pixels'

// All that is left of busy-clawd's wardrobe: his nightcap.

export const NOTHING: Look = {}
export const NIGHTCAP: Look = { hat: 'nightcap' }
export const NOBODY: Everyone = { him: NOTHING, minis: [NOTHING, NOTHING, NOTHING, NOTHING, NOTHING] }
export const isSameLook = (one: Look, other: Look): boolean => one.hat === other.hat

/** His nightcap, on a head whose top left is there: the one he puts on by himself, out of usage, and the one in his wardrobe. */
export const nightcapOn = (x: number, y: number): void => {
  if (paint.isCoarse) {
    // Its white rim comes right down to his eyes, so that no character of it has more than two colors.
    r(x + 2, y - 10, 12, 2, BLUE)
    r(x, y - 8, 18, 2, BLUE)
    r(x - 2, y - 6, 24, 4, BLUE)
    r(x - 4, y - 6, 4, 8, BLUE)
    r(x - 6, y + 2, 4, 4, PAPER)
    return r(x - 2, y - 2, 28, 6, PAPER)
  }
  r(x, y - 5, 22, 3, BLUE)
  r(x - 1, y - 8, 19, 3, BLUE)
  r(x + 1, y - 10, 12, 2, BLUE)
  r(x - 4, y - 6, 4, 7, BLUE)
  edge(x - 6, Math.round(y) + 1, 5, 5)
  r(x - 6, y + 1, 5, 5, PAPER)
  r(x - 1, y - 2, 26, 3, PAPER)
}
/** Has him wear something from the next piece of him on. */
export const dress = (look: Look = NOTHING, _cap = 0): void => {
  for (const key in dressed) delete dressed[key as keyof typeof dressed]
  if (look.hat !== 'nightcap') return
  const hat = { x: 0, y: 0, draw: nightcapOn, tall: 10, over: () => 10, isOnEars: true }
  Object.assign(dressed, { hasNightcap: true, hat, body: (x: number, y: number) => {
    Object.assign(hat, { x, y })
    nightcapOn(x, y)
  } })
}
