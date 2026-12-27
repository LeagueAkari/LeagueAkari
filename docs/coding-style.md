# Vue and TypeScript style

Apply these conventions to the code you change. [Prettier](../.prettierrc.yaml) handles formatting.

## Functions

- In Vue SFCs, use arrow functions in both `<script>` and `<script setup>`.
- In TypeScript modules, use `function` or `export function` for named top-level functions,
  including composables. Use arrows for nested functions and callbacks.
- Keep native syntax for class methods, constructors, accessors and function types. Preserve
  overloads, generators and required `this` binding.
- Define arrow functions before their first synchronous use, including `watchEffect` and
  watchers with `immediate: true`.

## Logical spacing

Use one blank line between independent functions, methods and multiline object handlers.
Separate declarations by purpose and keep dependencies in initialization order. In functions,
separate guards, computation and side effects. Keep related statements and their comments together.
Use braces and multiple lines for substantive control flow.

```ts
export function summarize(values: number[]) {
  if (values.length === 0) {
    return null
  }

  const total = values.reduce((sum, value) => sum + value, 0)
  return { count: values.length, total }
}
```
