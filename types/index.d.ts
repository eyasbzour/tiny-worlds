export type Act = 'think' | 'read' | 'edit' | 'command' | 'web' | 'reply' | 'compact' | 'ask' | 'done' | 'idle' | 'stuck'
export type World = 'ship' | 'desk' | 'cave' | 'painter' | 'farm' | 'space' | 'detective' | 'wizard' | 'kitchen' | 'train' | 'orchestra'
/** Which worlds may come: those that are off, and the order they come in, or the one he stays in. Every session has its own, and starts with what `/world save` or `/world pin` kept, if anything. Without an order it is any that is on. With one, it doesn't matter what is off. */
export type Choice = { off: readonly World[]; order: readonly World[] }
/** What every world is told about the session. */
export type Scene = {
  world: World
  act: Act
  /** Goes up with every message, and picks between versions of the same moment. */
  seed: number
  /** Subagents at work. */
  helpers: number
  /** Commands that failed lately, 0 to 3. */
  storm: number
  /** Whether the 5-hour limit is nearly used up. */
  isTired: boolean
  /** How far along he is in the order of worlds, if there is one: counts the messages since it was set. */
  place?: number
  /** With which message, counted by `seed`, someone comes by next. */
  visitAt?: number
  /** The same in more detail: all of it for the desk, and for the others who works for him, how that ended, what still runs and whether he gets through. An older version leaves it out. */
  desk?: Doing
  /** Shown beside the picture during the `/world demo` tour, and which tour that is. */
  label?: string
  trip?: number
  /** Goes up whenever `/world` asks for him, which brings him back if he was yanked out. */
  calls?: number
  /** In the tour, something that otherwise only comes now and then: how he turns up, what he does when he thinks for long, who comes by, how he is yanked out, or one of the things he does when he is bored. */
  show?: 'arrives' | 'broods' | 'surprise' | 'yank' | number
}

/** What a phone shows, if he is there: the scene, whether he is just being shoved in or yanked out, and whether he stands on a question, which has a picture of its own. */
export type Phone = { scene: Scene; way?: 'in' | 'out'; isOnQuestion?: boolean }

// ---- What busy-clawd's own Clawd is told, who works at the desk ----

/** The kinds of work he does himself. */
export type OwnWork = 'command' | 'reply' | 'code' | 'read' | 'web'
/** What his screen can show: his own work, how his agents are getting on while he has none, or that he can't get through. */
export type ScreenAct = OwnWork | 'team' | 'stuck'
/** What he is acting out. He ponders on his feet before the work starts, and thinks at his computer after that. Interrupted there, he pauses where he is. */
export type DeskAct = 'idle' | 'ponder' | 'think' | 'pause' | 'lost' | 'spent' | 'compact' | 'done' | ScreenAct
/** How an agent ended that didn't finish: something went wrong, or it was stopped. */
export type Cut = 'failed' | 'stopped'
/** The commands left running in the background, as one: still going, or how the last of them ended. */
export type Shell = 'running' | 'completed' | Cut
/** A message: to the agent that has this number, or else a letter to or from another session. `isJob` is what an agent was started with. */
export type Mail = { id: number; way: 'out' | 'in'; to?: number; isJob?: boolean }
/**
 * What he is doing, the last work he did himself (which is what he thinks over), which of the five computers he has for this
 * response, and a number for each agent now working for him, oldest first. `born` counts every agent so far, so no two ever
 * share a number. `cut` has the latest agents that didn't finish. `isCompacted` says whether the last compaction worked, and
 * `mail` has the latest messages, oldest first. `refusals` counts the times Claude wouldn't do something. `silly` says which
 * silly thing he is to do in this think, if it lasts. Nothing here fills in `looks` and `tiny`.
 */
export type Doing = {
  act: DeskAct
  task: OwnWork | null
  computer: number
  helpers: readonly number[]
  born: number
  cut?: readonly { id: number; how: Cut }[]
  shell?: Shell
  isCompacted?: boolean
  mail?: readonly Mail[]
  looks?: readonly { id: number; look: number }[]
  refusals?: number
  tiny?: readonly { id: number; of: number }[]
  silly?: number
}
/** What someone has on, and what everyone has on: he himself, and the looks of his helpers. */
export type Look = { hat?: string }
export type Everyone = { him: Look; minis: readonly [Look, Look, Look, Look, Look] }

declare module 'claude-code' {
  interface PluginState {
    'tiny-worlds': { scene: Scene; tour: Scene | null; isHidden: boolean; mine: Choice | null; isInWindowsTerminal: boolean; phone: Phone | null }
  }
}
