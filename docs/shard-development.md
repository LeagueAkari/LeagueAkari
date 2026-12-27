# Shard development

## Scope and contracts

Use these boundaries for new shards and features moving between shards. For an older shard,
keep a requested narrow fix local. If the change could involve reorganizing an unstructured shard
and the scope is unclear, clarify the scope before expanding it.

Preserve shard IDs, registration identity, IPC namespaces, call and event names, settings keys,
`propSync` keys, store shapes and persisted data unless the task explicitly changes them.
Keep existing public constants as aliases when callers depend on them. Separate mechanical
extraction from behavior changes. Inspect the actual types, schemas and adapters before adding
fallbacks or null checks.

## Registration and lifecycle

- Decorate the entry class with `@Shard(id)`. Main IDs normally end in `-main`. Register it with
  `manager.use(...)` in [main bootstrap](../src/main/bootstrap/index.ts) or the relevant
  [renderer shard registries](architecture.md#renderer-windows). Every dependency must be registered in
  the same manager.
- Main uses constructor metadata for injection. In the renderer, mark constructor dependencies
  with `@Dep(...)`. Use `@Config()` for the configuration passed at registration.
- The [manager](../src/shared/akari-shard/manager.ts) constructs dependencies first, awaits
  `onInit` in initialization order, then runs `onFinish`. Release owned subscriptions, reactions,
  timers and pending work in `onDispose`, which runs in reverse order.
- Register persisted settings, call `applyToState()` and then expose the selected fields through
  [state sync](architecture.md#state-and-ipc). Add renderer wrappers and a store only where
  consumers need them. See [main](../src/main/shards/self-update/index.ts) and
  [renderer](../src/renderer-shared/shards/self-update/state-sync.ts) examples.
- Call Vue composables inside setup or callbacks registered through
  `setupInAppScope.addSetupFn(...)`. Keep module initialization free of Vue scope dependencies.
  Use TSX for complex VNode trees and preserve Vue event names such as `onUpdate:show`.

## Module ownership

Keep a small, cohesive flow together. Prefer a private method for a single-owner branch.
For refactors, leave files under 500 lines intact unless explicitly asked to split them or a
correctness issue requires it. Size alone never requires splitting a coherent flow.

| Module                                               | Owns                                                                                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `index.ts`                                           | Dependency injection, settings and state wiring, lifecycle, module construction and thin public methods |
| `context.ts`                                         | Typed dependencies, constants and local contracts shared by multiple internal modules                   |
| `state.ts` / `store.ts`                              | MobX state and settings / Pinia store                                                                   |
| `ipc-handlers.ts`                                    | IPC registration and delegation, returning the operation’s actual result                                |
| `*-controller.ts`                                    | Coordination, subscriptions, routing, registrations and settings resolution                             |
| `*-loader.ts`                                        | Fetching, refreshing, caching and normalizing data                                                      |
| `*-executor.ts`                                      | A command with side effects, cancellation or a structured outcome                                       |
| `platform.ts`                                        | Pure platform predicates                                                                                |
| `*-component.tsx` or descriptive `.vue`              | Colocated renderer components                                                                           |
| `*-notification.tsx`, `*-modal.tsx`, `*-dialogs.tsx` | JSX-heavy renderer UI                                                                                   |

For example, a controller watches the selected version and starts a refresh. A loader fetches
and caches that version. An executor applies the selected configuration. Keep migrated feature
logic out of `index.ts`.

Pure helpers, schemas and mapping tables can use descriptive filenames. They own no mutable state,
I/O, timers or coordination. Keep entity names, versioned migrations and the endpoint-based
[LCU state modules](../src/main/shards/league-client/lc-state/) in their existing conventions.

## Implementation rules

- Use descriptive names such as `_leagueClient`, `_settingFactory` and `_ipc`. Prefix private
  shard fields, constructor properties and methods with `_`.
- Guard platform-specific effects at every reachable boundary, including lifecycle hooks, IPC,
  process launches, file writes, installation and removal. Test guards with portable paths.
- Use `LoggerFactoryMain` or `LoggerRenderer`. Use `warn` for recoverable problems and `error`
  when the flow cannot continue. Never log tokens, credentials or sensitive command lines.
- For evolving development settings, inspect local state before introducing a versioned
  migration. Preserve released data contracts and test upgrades when a migration is required.
