import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderViewport } from 'claude-code'

import type { Act, Choice, Scene } from '../types'
import { choose, isWorld, list, NAMES, startOf, tell, tellSaved, worldFor } from './choice'
import { expect, follow, peek, reset } from './comings'
import { compacted, deskFor, ends, gets, getsUp, helpersNow, joins, leaves, leavesRunning, missed, resume, sitsDown, stillRuns, waits, writes } from './crew'
import { COLUMNS, ROWS } from './draw'
import type { Blocks } from './draw'
import { APP_COLUMNS, APP_ROWS } from './tiles'
import { loopOf } from './phone'
import { START, tourOf } from './tour'
import type { Stop } from './tour'

const scene = atom({ plugin: 'tiny-worlds', key: 'scene' } as const, START)
const tour = atom({ plugin: 'tiny-worlds', key: 'tour' } as const, null)
const phone = atom({ plugin: 'tiny-worlds', key: 'phone' } as const, null)
/** Whether it was sent away with `/world off`. */
const isHidden = atom({ plugin: 'tiny-worlds', key: 'isHidden' } as const, false)
/** Which worlds may come, in this session alone. Nothing until the session has looked for what was saved. */
const mine = atom({ plugin: 'tiny-worlds', key: 'mine' } as const, null)
/** Whether Windows Terminal turned out to be around a session that it doesn't tell so. */
const isInWindowsTerminal = atom({ plugin: 'tiny-worlds', key: 'isInWindowsTerminal' } as const, false)

/** From how much of the 5-hour limit he is worn out, in percent. */
const TIRED_FROM = 85
/** Free columns between the picture and the right edge of the window. */
const FROM_RIGHT = 1
/** How high the picture is over a question, and how high the window has to be for it, in rows. */
const OVER = 7, ROOMY = 28
/** The message box's line and the row for notices above it. Anything over those has to be asked for. */
const LOWEST = 2

/** Housekeeping that shows nothing worth acting out. */
const QUIET = /^Todo|^Task(Create|Update|List|Get)$|^EnterPlanMode$/
/** Those that start an agent. He writes out what it is to do. */
const STARTS = /^(Agent|Task|Workflow)$/
const KINDS: readonly (readonly [RegExp, Act])[] = [
  [/^(AskUserQuestion|ExitPlanMode)$/, 'ask'],
  [/^(Edit|MultiEdit|Write|NotebookEdit)$/, 'edit'],
  [/^Web|browser|chrome/i, 'web'],
  [/^(Agent|Task|Workflow)$|SendMessage$|send_message/, 'reply'],
  [/^(Read|Grep|Glob|LSP|Skill|ToolSearch)$|read|search|list|get/i, 'read'],
]
const actFor = (tool: string): Act | undefined => (QUIET.test(tool) ? undefined : KINDS.find(([pattern]) => pattern.test(tool))?.[1] ?? 'command')

let act: Act = 'idle'
let tours = 0
/** Whether the session runs in a terminal. The desktop app has no layouts to choose from. */
let isInTerminal = true

/** Whether it is the question dialog that he waits at. */
let isAsking = false
const tellPhone = async ($: EngineInterface): Promise<void> => follow($, await read($, scene), isAsking)

/** Has him come back, if he was yanked out. */
const call = ($: EngineInterface): Promise<unknown> => update($, scene, was => ({ ...was, calls: (was.calls ?? 0) + 1 }))

// Nothing waits for the picture, and nothing here may ever get in Claude's way.
const change = ($: EngineInterface, what: Partial<Scene>): void => {
  const desk = deskFor(act)
  void update($, scene, was => ({ ...was, ...what, desk })).then(() => tellPhone($)).catch(() => undefined)
}
const show = ($: EngineInterface, now: Act | undefined): void => {
  if (now === undefined || now === act) return
  act = now
  change($, { act })
}
const measure = async ($: EngineInterface): Promise<void> => {
  const { rateLimits } = await $.session.usage()
  change($, { isTired: (rateLimits.find(({ kind }) => kind === 'five_hour')?.percentUsed ?? 0) >= TIRED_FROM })
}
const blow = ($: EngineInterface, by: number): void =>
  void update($, scene, was => ({ ...was, storm: Math.max(0, Math.min(3, was.storm + by)) })).then(() => tellPhone($)).catch(() => undefined)

/** An agent begins to work. Only who started it has to be looked up. */
const greet = async ($: EngineInterface, id: string): Promise<void> => {
  const agents = await $.agent.list().catch(() => [])
  joins(id, agents.find(one => one.id === id)?.parentId === undefined)
  change($, { helpers: helpersNow() })
}
/** Claude has written to one of his agents or, if none goes by that id or name, to another session. */
const write = async ($: EngineInterface, to: string): Promise<void> => {
  const agents = await $.agent.list().catch(() => [])
  writes((agents.find(({ id }) => id === to) ?? agents.findLast(({ name }) => name === to))?.id)
  change($, {})
}
/** What Claude Code puts around a message that another session's Claude wrote, and what it notes when something in the background ends: its id and its status come before anything that anyone wrote. */
const LETTER = /^[^<]*<cross-session-message\b/
const ENDED = /<task-id>([\w-]+)<\/task-id>(?:\s*<([\w-]+)>[^<]*<\/\2>)*?\s*<status>(\w+)<\/status>/g

/** What new sessions start with. Fails if it can't be read. */
const saved = async ($: EngineInterface): Promise<Choice> => startOf(await $.store.get('saved'), await $.store.get('pin'), await $.store.get('choice'))
/** Keeps it, all at once. Nothing but a command that says so ever does. */
const save = async ($: EngineInterface, { off, order }: Choice): Promise<void> => {
  await $.store.set('saved', { off, order })
}
let hasTold = false
/** Which worlds may come. What was saved is the only thing sessions share, and each looks at it once, so a later one doesn't move those already open. */
const chosen = async ($: EngineInterface): Promise<Choice> => {
  const had = await read($, mine)
  if (had !== null) return had
  try {
    const choice = await saved($)
    await update($, mine, () => choice)
    return choice
  } catch {
    // The next message tries again
    if (!hasTold) void Promise.resolve($.ui.toast('tiny-worlds: your saved worlds could not be read, so they are mixed for now.')).catch(() => undefined)
    hasTold = true
    return { off: [], order: [] }
  }
}

/** Someone comes by after this many messages, at the least and at the most. */
const VISITS = { least: 4, most: 15 }
/** With which message the next one comes, now that this many have been sent. */
const visitAfter = ({ seed, visitAt }: Scene): number =>
  visitAt !== undefined && visitAt > seed ? visitAt : seed + VISITS.least + Math.floor(Math.random() * (VISITS.most - VISITS.least + 1))

/** Steps through a tour, unless another one has started since. */
const play = ($: EngineInterface, mine: number, stops: readonly Stop[], i = 0): void => {
  if (mine !== tours) return
  const stop = stops[i]
  void update($, tour, () => (stop === undefined ? null : { ...START, seed: i, trip: mine, ...stop })).catch(() => undefined)
  if (stop !== undefined) $.clock.after(stop.ms, () => play($, mine, stops, i + 1))
}

/** When a Command Prompt or PowerShell is opened by itself, Windows 11 hands it over to Windows Terminal, which can't set `WT_SESSION` any more. But then its OpenConsole has started right after the console of one of the programs this session runs in. */
const LOOK = `$all = Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,CreationDate
$id = $PID
for ($i = 0; $i -lt 20; $i++) {
  $its = $all | Where-Object { $_.ProcessId -eq $id }
  if (-not $its) { break }
  foreach ($old in $all | Where-Object { $_.Name -eq 'conhost.exe' -and $_.ParentProcessId -eq $id }) {
    foreach ($new in $all | Where-Object { $_.Name -eq 'OpenConsole.exe' }) {
      $s = ($new.CreationDate - $old.CreationDate).TotalSeconds
      if ($s -ge 0 -and $s -lt 2) { 'yes'; exit }
    }
  }
  $id = $its.ParentProcessId
}`
const lookAround = async ($: EngineInterface): Promise<void> => {
  if (await read($, isInWindowsTerminal)) return
  const { stdout } = await $.process.run(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', LOOK], { timeoutMs: 15_000 })
  if (stdout.trim() === 'yes') await update($, isInWindowsTerminal, () => true)
}

/** Only Windows Terminal is known to come with a font that has the finer blocks. Windows without the name of any terminal is its old console, where a Command Prompt that runs as administrator opens. */
const blocksOf = async ($: EngineInterface): Promise<Blocks> => {
  const [wt, program, os] = await Promise.all([
    $.env.get('WT_SESSION').catch(() => undefined),
    $.env.get('TERM_PROGRAM').catch(() => undefined),
    $.env.get('OS').catch(() => undefined),
  ])
  return wt !== undefined || (await read($, isInWindowsTerminal)) ? 'fine' : os === 'Windows_NT' && program === undefined ? 'halves' : 'quarters'
}

/** Whether there is room for him over a question. */
const hasRoom = (viewport: RenderViewport | undefined): boolean => viewport?.isFullscreen === true && viewport.rows >= ROOMY && viewport.columns >= COLUMNS + FROM_RIGHT

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'world', description: `Choose the tiny worlds. /world picks one at random and stays there in this session, /world ship stays on the ship, /world random mixes them, one per message, /world pin ship in every new one too until /world unpin, /world save keeps all that was chosen here for new ones, /world order ship farm goes through them, /world demo ship plays every scene of it, /world only, off or on with names says which may come in this session, /world list names them all, /world off and on hides and shows him. There are ${NAMES.join(', ')}.`, argumentHint: '[name | demo | pin | unpin | save | order | random | only | off | on | list]', immediate: true }).catch(() => undefined)
    isInTerminal = e.surface === 'terminal'
    if (isInTerminal && (await blocksOf($)) === 'halves') void lookAround($).catch(() => undefined)
    // A reload may come in the middle of anything, so he starts at rest.
    const choice = await chosen($)
    resume((await read($, scene)).desk)
    const desk = deskFor('idle')
    void update($, scene, was => ({ ...was, act: 'idle' as const, helpers: 0, world: worldFor(was, choice), desk })).catch(() => undefined)
    // One that was playing has stopped with the old code
    play($, ++tours, [])
    reset($)
    void measure($).catch(() => undefined)

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      act = 'think'
      // From here on he shows what Claude does, not the rest of a tour
      play($, ++tours, [])
      sitsDown()
      const desk = deskFor(act)
      const choice = await chosen($)
      void update($, scene, was => ({ ...was, act: 'think' as const, seed: was.seed + 1, visitAt: visitAfter(was), place: (was.place ?? 0) + 1, world: worldFor(was, choice), desk }))
        .then(async () => {
          const now = await read($, scene)
          await tellPhone($)
          if (now.seed === now.visitAt) expect($, now)
        })
        .catch(() => undefined)
    } else {
      void greet($, e.agentId).catch(() => undefined)
    }

    return next(e)
  })

  // Looks at what kind of piece streams by, never at its words, and hands every one on as it came.
  on('turn.step', async function* ($, e, next) {
    // Whether all that is left to wait for is an agent
    let isStarting = false
    if (e.agentId === undefined) {
      waits(false)
      // Whatever he asked has been answered
      if (act === 'ask') show($, 'think')
    }
    for await (const piece of next(e)) {
      if (e.agentId === undefined) {
        if (piece.kind !== 'engine' && missed(false)) change($, {})
        if (piece.kind === 'tool') isStarting = STARTS.test(piece.name)
        if (piece.kind === 'thinking') show($, 'think')
        else if (piece.kind === 'text') show($, 'reply')
        else if (piece.kind === 'tool') {
          isAsking = piece.name === 'AskUserQuestion'
          show($, actFor(piece.name))
        }
      }
      yield piece
    }
    if (e.agentId !== undefined) return
    waits(isStarting)
    if (isStarting) change($, {})
    void measure($).catch(() => undefined)
  })

  on('classic.PostToolUseFailure', ($, e, next) => {
    if (e.agent_id === undefined && !e.is_interrupt) blow($, 1)

    return next(e)
  })
  on('classic.PostToolUse', ($, e, next) => {
    if (e.agent_id === undefined && /^(Bash|PowerShell)$/.test(e.tool_name)) {
      blow($, -1)
      // All that is looked at in the answer: whether the command goes on in the background
      const { backgroundTaskId } = Object(e.tool_response) as { backgroundTaskId?: unknown }
      if (typeof backgroundTaskId === 'string') {
        leavesRunning(backgroundTaskId)
        change($, {})
      }
    }

    return next(e)
  })
  on('classic.Stop', ($, e, next) => {
    if (e.background_tasks !== undefined && stillRuns(e.background_tasks.filter(({ status }) => status === 'running' || status === 'pending').map(({ id }) => id))) change($, {})

    return next(e)
  })

  // Comes just before the response it starts. Only who sent it matters here, and for a note about a command that ended, how it ended.
  on('prompt.submit', ($, e, next) => {
    if (e.origin.kind === 'peer-send-message' || (e.origin.kind === 'peer' && LETTER.test(e.text))) gets()
    if (e.origin.kind === 'task-notification') {
      const over = [...e.text.matchAll(ENDED)].map(([, id = '', , status = '']) => ends(id, status === 'completed' || status === 'failed' ? status : 'stopped'))
      if (over.includes(true)) change($, {})
    }

    return next(e)
  })
  // A message of Claude's own, once it has gone through
  on('session.send', async ($, e, next) => {
    const done = await next(e)
    if (e.agentId === undefined && e.origin.kind === 'model' && done.isDelivered) void write($, e.to).catch(() => undefined)

    return done
  })
  // Claude Code keeps an empty row for every request that failed and is about to be tried again
  on('session.append', { door: 'notice', message: { name: 'api_error' } }, ($, e, next) => {
    if (e.agentId === undefined && missed(true)) change($, {})

    return next(e)
  })

  on('session.compact', { trigger: ['manual', 'auto', 'plugin'] }, async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    const before = act
    show($, 'compact')
    compacted(false)
    try {
      const done = await next(e)
      compacted(done.skip === undefined)
      return done
    } finally {
      show($, before)
      void measure($).catch(() => undefined)
    }
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      getsUp(e.reason)
      act = e.reason === 'answer' ? 'done' : 'idle'
      change($, { act })
      void measure($).catch(() => undefined)
    } else {
      leaves(e.agentId, e.reason)
      change($, { helpers: helpersNow() })
    }

    return next(e)
  })

  on('command.run', { command: 'world' }, async ($, e) => {
    const say = (text: string): { text: string; isTextDisplayOnly: true } => ({ text, isTextDisplayOnly: true })
    const isOnPhone = await $.session.surfaces().then(all => all.includes('mobile')).catch(() => false)
    if (isInTerminal && !isOnPhone && !e.presentation.isFullscreen) return say('The tiny worlds need the fullscreen layout: type /tui fullscreen.')
    const words = e.args.toLowerCase().split(/[\s,]+/).filter(word => word !== '')
    const [first] = words
    if (words.length === 1 && (first === 'off' || first === 'on')) {
      await update($, isHidden, () => first === 'off')
      if (first === 'on') await call($)
      if (first === 'on') peek($, await read($, scene))
      return say(first === 'off' ? 'He is gone. Type /world on to get him back.' : 'He is back.')
    }
    const was = await chosen($)
    if (words.length === 1 && first === 'list') return say(list(was, (await read($, scene)).world) + (await saved($).then(tellSaved).catch(() => ' What is saved could not be read.')))
    if (first === 'save') {
      if (words.length > 1) return say('Choose them first, for example with /world only ship farm, and then type /world save.')
      try {
        await save($, was)
      } catch {
        return say('That could not be saved. Try it again.')
      }
      return say(`Saved.${tellSaved(was) || ' New sessions mix all the worlds.'} Other open sessions stay as they are.`)
    }

    if (first !== 'demo') {
      const choice = choose(was, words, (await read($, scene)).world)
      if (typeof choice === 'string') return say(choice)
      try {
        if (first === 'pin' || first === 'unpin') await save($, { ...(await saved($)), order: choice.order })
      } catch {
        return say('That could not be saved, so nothing has changed. Try it again.')
      }
      await update($, mine, () => choice)
      // It shows at once, unless he is somewhere he may stay. An order starts with the next message.
      await update($, scene, now => {
        const isFine = choice.order.length === 0 && !choice.off.includes(now.world)
        return { ...now, place: 0, world: isFine ? now.world : worldFor({ ...now, place: 0 }, choice) }
      })
      if (first !== 'off') await update($, isHidden, () => false)
      play($, ++tours, [])
      if (first !== 'off') await call($)
      peek($, await read($, scene))
      return say(
        first === 'pin' ? `Pinned here and in every new session: ${choice.order[0]}. Other open sessions stay as they are. Type /world unpin to undo it.`
        : first === 'unpin' ? `Nothing is pinned any more. ${tell(choice)}`
        : tell(choice) + (await saved($).then(tellSaved).catch(() => '')),
      )
    }
    // Only a look, which changes nothing about where he goes next
    const [, named] = words
    if (words.length > 2 || (named !== undefined && !isWorld(named))) return say(`A demo is of one world, for example: /world demo ship. The worlds are ${NAMES.join(', ')}.`)
    if (named !== undefined) await update($, scene, now => ({ ...now, world: named }))
    await update($, isHidden, () => false)
    const stops = tourOf((await read($, scene)).world)
    play($, ++tours, stops)

    return say(`Look above the right end of the message box: ${stops.length} scenes, a few seconds each. Your next message ends it.${named === undefined ? '' : ` To stay here, type /world ${named}.`}`)
  })

  // It floats over the end of the chat, and the chat shows wherever nothing is drawn. So it takes no room and hides nothing but what is right behind it.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    if (e.surface !== 'terminal' && e.surface !== 'desktop') return next(e)
    const isApp = e.surface === 'desktop'
    const { floatRows, floatColumns } = e.props
    // In a terminal he stands in the message box's own line, and in the app on its edge
    const [width, height, below] = isApp ? [APP_COLUMNS, APP_ROWS, 0] : [COLUMNS, Math.min(ROWS, floatRows + LOWEST), LOWEST]
    if (floatColumns < width + FROM_RIGHT || (await read($, isHidden))) return next(e)
    const props = { ...((await read($, tour)) ?? (await read($, scene))), isApp, blocks: await blocksOf($) }
    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" right={FROM_RIGHT} bottom={-below} width={width} height={height}>
          <Client key="stage" module="./stage.tsx" width={width} height={height} props={props} />
        </Box>
      </Box>
    )
  })

  // A phone has no room beside the message box, only above it, and he takes some of it up there. Nothing of ours runs on it, so he comes as a drawing that moves by itself.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface !== 'mobile' || (await read($, isHidden))) return next(e)
    const stop = await read($, tour)
    const now = stop === null ? await read($, phone) : { scene: stop }
    if (now === null || now.isOnQuestion === true) return next(e)
    const { Box, Svg, Text } = $.ui.resolve(e)

    return (
      <Box justifyContent="flex-end" alignItems="center" gap={1}>
        {stop?.label !== undefined && <Text dimColor>{stop.label}</Text>}
        <Svg source={loopOf(now)} alt={`Clawd, ${now.scene.world}`} isInteractive />
      </Box>
    )
  })
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const its = await next(e)
    if (e.surface !== 'mobile' || (await read($, isHidden))) return its
    const { Box, Svg } = $.ui.resolve(e)
    const { world, seed, isTired, storm } = await read($, scene)

    return (
      <Box flexDirection="column">
        <Box justifyContent="flex-end">
          <Svg source={loopOf({ scene: { world, seed, isTired, storm, act: 'ask', helpers: 0 } })} alt="Clawd waves, with a question mark" isInteractive />
        </Box>
        {its}
      </Box>
    )
  })

  // In a terminal a question takes the place of the message box, and he would be gone just when he has something to ask. So he stands on it.
  on('ui.render', { component: 'AskUserQuestion' }, async ($, e, next) => {
    const its = await next(e)
    if (e.surface !== 'terminal' || !hasRoom(e.viewport) || (await read($, isHidden))) return its
    const { Box, Client } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        <Box justifyContent="flex-end" paddingRight={FROM_RIGHT}>
          <Client key="over" module="./stage.tsx" props={{ ...(await read($, scene)), act: 'ask', blocks: await blocksOf($), rows: OVER }} />
        </Box>
        {its}
      </Box>
    )
  })
  // When he needs permission nothing may be drawn but in rows the chat leaves free. Mostly there are none, and then Claude Code says that something is missing.
}
