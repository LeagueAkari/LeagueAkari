# League Akari

League Akari is an Electron and Vue 3 desktop companion for the League Client (LCU).
The project uses TypeScript, electron-vite and Yarn 4.

## Choose guides by task

Before investigating, implementing or reviewing a change, read the sections that match the
behavior involved. Follow each applicable link when a task crosses layers. Revisit this index
if tracing a symptom leads to a different subsystem.

### Code, processes and state

- **Writing, refactoring or reviewing Vue, TS or TSX** — [Coding style](docs/coding-style.md)
  for function syntax, setup order, immediate watchers and logical spacing.
- **Deciding where code belongs** — [Architecture](docs/architecture.md) for Electron main,
  preload, renderer and shared responsibilities. For a new window, build entry or missing
  window dependency, start with the [window registry map](docs/architecture.md#renderer-windows).
- **Creating, extending, splitting or reviewing a main or renderer shard** —
  [Shard development](docs/shard-development.md) for dependency injection, registration,
  lifecycle, cleanup, platform guards and contract compatibility. Use
  [module ownership](docs/shard-development.md#module-ownership) to place controllers, loaders,
  executors, IPC handlers and stores.
- **Adding a setting, changing IPC or tracing stale state** —
  [State and IPC](docs/architecture.md#state-and-ipc) for MobX, Pinia, `propSync`, persistence,
  calls and events. Check [shard contracts](docs/shard-development.md#scope-and-contracts)
  before changing IDs, keys, payloads, stored values or migrations.

### Renderer and navigation

- **Building or reviewing a screen, control, dialog or shared component** —
  [Renderer UI](docs/renderer-ui.md) for consistency across related components, Naive UI,
  native browser defaults and interaction states. For dragging, order, selection or tab
  lifecycle, also check [TabBar](src/renderer-shared/components/tab-bar/README.md).
- **Editing locale YAML, translated sentences, inline markup or independent counts** —
  [Localization](docs/renderer-ui.md#localization) for i18next interpolation, slots and plurals.
- **Changing layout, colors, dark mode, theme presets, Canvas charts or scoped CSS** —
  [Themes and Tailwind](docs/renderer-ui.md#themes-and-tailwind-v4) for semantic tokens,
  theme attributes, Tailwind v4 and SFC `@reference`.
- **Navigating to a setting, lazy view, tab, dialog or another window** —
  [Akari Navigation](specs/akari-navigation.md) for paths, step registration, readiness,
  cancellation, deadlines and focus or scroll behavior.

### Data and diagnostics

- **Choosing LCU or SGP, adding an endpoint or diagnosing regional failures** —
  [LCU and SGP](docs/sgp-data-source.md) for League Servers configuration, token types,
  Tencent cross-region support, endpoint capabilities and proxy or network failures.
  For captured responses and their coverage, see [API fixtures](src/shared/test-fixtures/api/README.md).
- **Changing OP.GG, QQ101 or GTIMG data** — [Champion data](docs/champion-data.md) for raw
  responses, adapters, projections, units, rankings, recommendations and empty results.
  Check [query behavior](docs/champion-data.md#查询与空数据) for patch selection, daily snapshots,
  Mayhem comparisons and cancellation.
- **Reproducing a UI bug or verifying behavior in Electron** — [Debugging](docs/debugging.md)
  for Playwright MCP/CDP attachment, window selection, renderer globals and HMR.
  Use [events and logs](docs/debugging.md#events-and-logs) for LCU subscriptions and runtime
  diagnostics. Check [side effects](docs/debugging.md#side-effects) before changing live state.

For example, a new persistent toggle involves coding style, renderer UI, state sync and the
owning shards. A wrong win rate calls for checking the provider’s units and the renderer’s
cached value before changing the formatter.

## Code entry points

- Startup and registration — [main](src/main/main.ts), [bootstrap](src/main/bootstrap/index.ts),
  [shard manager](src/shared/akari-shard/manager.ts).
- Windows and IPC — [window manager](src/main/shards/window-manager/), [preload](src/preload/index.ts),
  [main IPC](src/main/shards/ipc/) and [renderer IPC](src/renderer-shared/shards/ipc/).
- UI — [window apps](src/renderer/), [shared components](src/renderer-shared/components/),
  [renderer shards](src/renderer-shared/shards/) and [locales](src/shared/i18n/).
- Client data — [LCU connection](src/main/shards/league-client/), [SGP](src/main/shards/sgp/),
  [HTTP clients](src/shared/http-api-axios-helper/), [types](src/shared/types/) and
  [adapters](src/shared/data-adapter/).
- Build and packaging — [scripts](package.json), [Vite entries](electron.vite.config.ts),
  [Electron Builder](electron-builder.yml) and [native packages](native/README.md).

## Working conventions

- Keep a small unit in one file. When it needs dedicated helpers, types, styles or tests, group
  them in a feature directory. Export shared contracts through `index.ts`. Keep broad shared
  directories for primitives used across unrelated features.
- Keep documentation focused on lasting project conventions and design decisions. Update affected
  guides when behavior changes. Create new documents only when explicitly requested. Keep
  investigation logs, plans, verification summaries and handoff notes in the conversation.
- Format only the files in the commit with `yarn prettier --write <files>`. Use a scoped message
  such as `feat(match-card): update team labels`. Include a `Co-authored-by` trailer for AI-assisted
  commits in this repository.

## Verification

Use `yarn dev` for Electron, `yarn storybook` for components, `yarn typecheck` for both TypeScript
targets and `yarn test` for Vitest. Use `yarn build` for production output and `yarn build:win` or
`yarn build:mac` for packaging.

Add or keep tests only for user-visible behavior, business invariants, persistence, protocols or
critical cross-layer flows. Prefer representative cases and boundaries. Never assert against Vue
or TypeScript source text or extract trivial helpers solely for testing. Verify UI, native
integrations and packaging in their actual runtime. Mocks only cover the surrounding orchestration.
