# Debugging Electron windows

## Connect to the running app

Use the configured Playwright MCP connection first. Select the target by its HTML URL and confirm
`window.akariWindowType` before interacting. Each [window](architecture.md#renderer-windows) has
its own renderer and shard registry.

If no League Akari tabs appear, check that `yarn dev` is running and the active host enables
Playwright MCP. Compare its CDP endpoint with the dev port in [bootstrap](../src/main/bootstrap/index.ts).
The project configuration is in [.codex/config.toml](../.codex/config.toml), [.mcp.json](../.mcp.json)
and [opencode.json](../opencode.json). The equivalent command is

```sh
npx @playwright/mcp@latest --cdp-endpoint=http://127.0.0.1:8944 --init-page ./scripts/playwright-mcp-init-page.cjs
```

The [init script](../scripts/playwright-mcp-init-page.cjs) clears forced media color scheme.
Only if attachment fails, check `http://127.0.0.1:8944/json/list` for targets. Once a tab is
visible, investigate LCU disconnections and HTTP errors separately from CDP connectivity.

## Inspect a renderer

Start with read-only queries. The renderer has the [preload bridge](../src/preload/index.ts)
and renderer shards. Use their APIs instead of Node globals.

```js
window.akariWindowType
window.akariManager._getInitializationReport()
Array.from(window.akariManager._instances.keys(), String)
```

```js
const shard = (id) => window.akariManager.getInstance(id)
await shard('app-common-renderer').getRuntimeInfo()
await window.lcuApi.gameflow.getPhase().then((response) => response.data)
```

- `window.lcuApi` requires `LeagueClientRenderer` and a connected client for live requests.
  The same phase is available at `akari://league-client/lol-gameflow/v1/gameflow-phase`.
  `window.sgpApi` exists in windows registering `SgpRenderer`.
- If views disagree, compare the same key in the direct response and cached state before
  inspecting formatters. For example, compare `window.lcuApi.ranked.getRankedStats(puuid)`
  with `shard('ongoing-game-renderer').getAll()` in a window that registers it.
- After a Vue edit, reload the selected tab once to distinguish a stale HMR module from
  a reproducible error. Keep evaluation results small and omit credentials and private data.

## Events and logs

Use the main window’s [Debug settings](../src/renderer/src-main-window/components/settings-modal/DebugSettings.vue)
or `renderer-debug-renderer` for event filters. For a temporary subscription, keep the disposer
and run `stop()` in the same console after reproducing the problem.

```js
const stop = shard('league-client-renderer').onLcuEventVue('/lol-gameflow/v1/**', (event) => {
  console.log(event.uri, event.eventType)
})
```

`shard('logger-renderer').debugRenderer(...)` writes to the selected console. Use
`shard('logger-renderer').openLogsDir()` for Winston logs. Packaged builds use
`app.getPath('logs')` (`~/Library/Logs/League Akari/`) on macOS and `logs/` beside the executable
elsewhere.
The SQLite database is `<userData>/LeagueAkari.db`.

## Native crash dumps

Packaged builds start Electron's crash reporter before creating windows. Reports stay on the
device. On Windows, look in `crashes/` beside `LeagueAkari.exe`. Save any needed dumps before
updating because the updater replaces the application directory. If that folder is unavailable,
or on macOS, Electron uses its default crash directory under the user's application data.
The startup log records the actual path under `Local crash dumps`.

When investigating a blank window, match the time of a `.dmp` file with the window's
`render-process-gone` log entry. A hung renderer or a JavaScript exception alone may leave no dump.

Keep dumps separate from routine log attachments. They may contain sensitive process memory.
Use the matching Electron version and architecture when resolving native stack frames.
On Windows, the packaged `_wer.dll` helper must match the executable's basename for Windows
Error Reporting to capture fast-fail crashes.

## Side effects

LCU writes can change game state. Shard setters can persist settings. Restore changes made through
`window-manager-renderer`, event filters and logging controls after debugging. Avoid exiting the app
unless requested.

Prefer selecting the intended tab directly. The internal
[renderer-link evaluator](../src/main/shards/app-common/renderer-link-protocol.ts) executes code
in another window. Its `main` target runs privileged code in development only. The protocol
returns HTTP 204 without returning the evaluated value.
