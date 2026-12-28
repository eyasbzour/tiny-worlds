# tiny-worlds

A Claude Code mod that puts a small animated Clawd above your message box. He acts out what Claude is doing: reading, editing, running commands, waiting for subagents. There are eleven worlds he can do it in, and by default you get a different one with each message.

![Clawd at work in all eleven worlds, one after the other](docs/tour.gif)

It uses no tokens. The mod only draws, and sends nothing to Claude or to any server.

## Install

In a terminal, type this in Claude Code, then answer `y` to add the marketplace and pick a scope. He needs the fullscreen layout (`/tui fullscreen`).

```
/plugin install tiny-worlds --marketplace eyasbzour/tiny-worlds
```

In the desktop app, click **+** next to the message box in the Code tab, then **Plugins**, then **Add marketplace**. Enter `eyasbzour/tiny-worlds` and choose **Add plugin**.

## Choose your worlds

![The commands in a terminal, with the wizard at the bottom right](docs/terminal.png)

| Type | What happens |
|---|---|
| `/world` | Picks a world at random and stays there in this session. Type it again for another one |
| `/world ship` | Stays on the ship in this session |
| `/world pin ship` | Stays on the ship here and in every session you start from now on. `/world pin` pins the world he is in |
| `/world unpin` | Lets go of the pin and mixes them again |
| `/world save` | Keeps what you chose in this session, the order and the worlds that are off, for every session you start from now on |
| `/world demo ship` | Plays every scene of the ship, in about two minutes, or until your next message. He doesn't follow Claude meanwhile, and nothing is saved. `/world demo` plays the world he is in |
| `/world order ship farm wizard` | Goes through these in this order, one per message, then starts over. You can name a world more than once |
| `/world random` | Mixes all the worlds that are on, one per message. New sessions do this too, unless you saved something else |
| `/world only ship farm` | Turns every other world off |
| `/world off cave train` | Turns these off |
| `/world on cave` | Turns it back on. `/world on all` turns on everything |
| `/world list` | Names all the worlds, and shows where he is, which are off, what you have chosen and what new sessions start with |
| `/world off` and `/world on` | Hides Clawd and brings him back |

Every session has a Clawd of its own, so these only count for the session you type them in. The exceptions are `pin`, `unpin` and `save`, which change what new sessions start with. If you turned worlds off before 0.17.0, they are off again. Sessions that are already open stay as they are, and in any of them you can still choose something else.

## The worlds

![A still from each of the eleven worlds](docs/worlds.png)

Each world has its own way of showing the same things. Editing is painting a picture in one and playing the piano in another. Every 4 to 15 messages somebody drops by unannounced and does something to him:

| World | Clawd is | What happens to him |
|---|---|---|
| `ship` | a sailor | a kraken drags him under, then spits him out |
| `desk` | at his computer | a cat sits on his head while he works |
| `cave` | a miner | a dinosaur picks him up and shakes him |
| `painter` | a painter | a snail slides across his face and leaves paint on it |
| `farm` | a farmer | a flying saucer takes the cow, then finds him too heavy |
| `space` | an astronaut | a whale gives him a ride |
| `detective` | a detective | a thief takes his hat, but it doesn't fit |
| `wizard` | a wizard | a dragon burns him black |
| `kitchen` | a chef | a mouse sits on his hat and steers him |
| `train` | a train conductor | he hangs on to a turtle with a balloon, until it pops |
| `orchestra` | a conductor | an opera singer blows his hat off |

![The surprise visitor of each world](docs/surprises.gif)

## Where he shows up

| Where | Is he there? |
|---|---|
| Terminal, fullscreen layout | Yes |
| Desktop app, Code tab | Yes, in sessions on your own computer |
| Claude app on a phone | Not yet. He is ready for it, but the app didn't draw mods when I tried it in a cloud session on an iPhone |
| Chat on claude.ai or in the app, Cowork, the VS Code panel | No |

![How he looks in the app, on dark and on light](docs/app.png)

## What he reacts to

- Thinking, reading, editing, running a command, browsing the web, writing a reply and compacting each have a scene.
- When Claude asks you a question, he stands on it with a big question mark and waves until you answer.
- Subagents show up as little helpers next to him. You can see which ones finish and which ones fail.
- When commands keep failing, things start to go wrong around him.
- When requests to Claude don't get through, he tries to fix the connection.
- From 85% of your 5-hour limit he is worn out.
- If you leave him alone for a while he gets bored and finds something to do, and later falls asleep. Once in a while a stage hook yanks him out in his sleep, and shoves him back in with your next message.

![Clawd on the ship, waving above a question from Claude](docs/asks.png)

He stands on top of notices and queued messages. If there is no room for him, he hides until there is.

Should the phone app start to draw mods, he will stand above the message box there, and only while there is work. When Claude is done he celebrates, gets bored and dozes off, until a stage hook yanks him out of the picture. With your next message it shoves him back in.

## Good to know

- I have only used it in Windows Terminal on Windows 11, with Claude Code 2.1.358. In other terminals it draws with coarser blocks, because their fonts may lack the fine ones. The old Windows console, where a Command Prompt opens when you run it as administrator, gets the coarsest.
- If you open a Command Prompt or PowerShell by itself, Windows 11 puts it in Windows Terminal without telling the programs in it. So on Windows, when no terminal gives its name, the mod runs one short PowerShell command as the session starts, which looks through the running programs for Windows Terminal. That takes about a second, and Claude doesn't wait for it.
- The desktop app is new in 0.9.0. So far I have only tested the drawing with Claude Code's own test tools, so please open an issue if something looks off.
- The drawing for phones is new in 0.15.0. It has only been tested with Claude Code's own test tools, and never been seen on a phone.
- Thin lines across Clawd in a terminal come from the font size. A character is often an odd number of pixels high, so the edges between rows get blended. Zooming in or out a step can change that.
- He is gone while Claude asks for permission to run something. Claude Code hides the message box then, and mods can only draw there when the chat leaves room.
- Above a question he only shows up in a terminal window with at least 28 rows.

## Working on it

```
claude --plugin-dir .      # try it for one session
claude plugin test .       # run the tests
claude plugin validate .
```

Each world is one file in `hooks/worlds/`. To add one, write its file, give it a visitor in `surprises.ts`, and add its name to `index.ts` and to the `World` type in `types/index.d.ts`.

## Credits

The Clawd at the desk, his animations and the way Clawd is drawn come from [busy-clawd](https://github.com/samyin999/busy-clawd) by samyin999, under the MIT license ([copy](LICENSE-busy-clawd.txt)). The other ten worlds were made for this mod.

The rest is under the [MIT license](LICENSE). Clawd is Anthropic's mascot. This is a fan project, and Anthropic has nothing to do with it.
