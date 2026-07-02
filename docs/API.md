# Widget control API

Everything on the scoreboard is driven through one object: `window.api`,
defined in `src/main.js`. The UI has no built-in controls — your service is
the only driver. All calls are synchronous and idempotent unless noted.

## How to call it

From anywhere that can run JS in the widget's webview. With Tauri (Rust side):

```rust
window.eval("api.goal('home')")?;
```

Or wire a WebSocket/HTTP bridge that forwards messages to these calls — the
API surface below is the contract.

## Match setup

```js
api.setMatch({ home: "FRA", away: "PAR", round: "FIFA WORLD CUP 2026 - ROUND OF 16" })
api.setTeam("home", "FRA")   // flag, code, and bar color update together
api.setRound("FIFA WORLD CUP 2026 - QUARTER-FINAL")
```

Team codes must exist in `src/teams.js` (`TEAMS_DB`) — FIFA 3-letter codes for
every team still alive, each with flag path and bar color. Unknown codes throw.

## Score

```js
api.goal("home")                    // +1 AND plays the full goal effect (~4.5s)
api.goal("away", { effect: false }) // +1 silently
api.setScore(2, 1)                  // hard-set, no effect
```

`api.goal()` returns `false` if an effect is already playing — the goal is
still counted, only the animation is skipped. Don't queue a second effect;
check `api.getState().effectPlaying` if you need to wait.

## Clock

```js
api.setClock(45 * 60)  // set countdown seconds (does not start it)
api.startClock()       // ticks down 1s at a time; clears halftime
api.stopClock()
api.halftime()         // stops the clock and shows "HT"
```

The clock is a countdown and stops itself at 00:00.

## Extra time

```js
api.setExtra(3)  // red "+3" tab slides out on the right
api.setExtra(0)  // slides back away
```

## Penalty shootout

```js
api.penalties(true)          // trays slide out under the bar
api.penalty("home", true)    // next slot green (scored) — returns slot index
api.penalty("away", false)   // next slot red (missed)
api.resetPenalties()         // clear kicks, keep trays out
api.penalties(false)         // tuck trays away AND reset the shootout
```

Slots fill left-to-right, 5 per side; `penalty()` returns `-1` when all five
are taken or the trays aren't out. The scored count next to each tray updates
automatically.

## State

```js
api.getState()
// {
//   teams: { home: {code, name, flag, color}, away: {...} },
//   score: { home, away },
//   clock: { remaining, running, half },
//   extra: 0,
//   penalties: { active, home: ["scored","missed","none",...], away: [...] },
//   effectPlaying: false
// }
```

JSON-safe snapshot — safe to serialize straight back over your bridge.

## Data

- `src/teams.js` — `TEAMS_DB` (all remaining teams: FIFA code, flag, color)
  and `REMAINING_MATCHES` (rest-of-tournament fixtures as of July 1).
- Flags are local SVGs in `src/flags/` (flagcdn), so no network needed at
  runtime.

## Timing notes

- Goal effect total: ~4.5s (collapse ~0.9s → green morph → GOOOAL sweep 2s →
  rebuild). Calls to `api.goal()` during it count the goal but skip the effect.
- Tray/tab slides: 500ms. Clock morph: 450ms per tick.
