# Renderer UI

## Component families

Inspect related production components before changing a control. Match layout, icons, theme
tokens, interaction states, semantic elements and public imports. When examples disagree,
prefer the consistent pattern in recently updated production UI. If the pattern must change,
update and verify the affected siblings together.

Prefer Naive UI controls. [Tailwind](../src/renderer-shared/assets/css/tailwind.css) loads theme
and utilities without Preflight. Native buttons, inputs, lists and headings retain browser styles.
Specify spacing, typography, border, background and applicable cursor, focus, disabled and hover
states. Preserve keyboard behavior and accessible names.

## Localization

Keep sentence order and punctuation in [locale YAML](../src/shared/i18n/). Use `{{name}}` for
plain values. For inline Vue content, import `TranslationComponent` from `i18next-vue` and pair
`{name}` in the translation with a named slot. Avoid the global `<i18next>` alias.

```yaml
matches_one: '{count} match'
matches_other: '{count} matches'
```

```vue
<TranslationComponent :translation="t('matches', { count: total })">
  <template #count>
    <strong>{{ total }}</strong>
  </template>
</TranslationComponent>
```

Each pluralized phrase takes its own numeric `count`. For two independent counts, translate the
phrases separately and compose them through named slots in an outer sentence. See
[CollectModeDescription](../src/renderer/src-main-window/views/player-tabs/components/player-tab/widgets/match-history-pagination/CollectModeDescription.vue).

## Themes and Tailwind v4

[useColorThemeAttr](../src/renderer-shared/composables/useColorThemeAttr.ts) sets `data-theme`
(mode) and `data-theme-id` (family) on the document root. Use `dark:` in templates and
`[data-theme='dark']` in manual CSS. Never rely on a `.dark` class, including in tests.

- Use semantic utilities such as `text-la-fg/60`, `bg-la-card`, `border-la-line/10` and
  `text-la-accent`. Use the corresponding `--la-*` variables in CSS.
- Define tokens and Naive UI overrides together in [theme presets](../src/renderer-shared/theme/presets/).
  Shared defaults live in `base.ts`. For a genuinely component-specific color use
  `--la-<component>-<role>`. Read concrete Canvas colors from reactive `useThemeVars()`.
  Game data, team colors and artwork can keep their own palettes.
- Prefer scale utilities and `gap-*`. Use slash opacity, explicit border and ring colors,
  trailing `!` for important utilities and `text-(color:--title-color)` for ambiguous variables.
  Reserve arbitrary values for cases the scale cannot express.
- In SFC styles, include the reference before `@apply` or other Tailwind directives.

```vue
<style scoped>
@reference '@renderer-shared/assets/css/tailwind.css';

.count {
  @apply text-la-accent font-bold;
}
</style>
```
