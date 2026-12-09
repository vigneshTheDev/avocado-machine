# React collection

React exercises practiced in TypeScript. Each entry keeps the `ts` language variant but uses the `typescript-react-vitest` runner: `solution.tsx`, `solution.template.tsx`, and `solution.test.tsx`. Test files opt into jsdom with a `// @vitest-environment jsdom` first line and use React Testing Library with Vitest fake timers.

`tsconfig.json` here type-checks the collection as browser code: it loads the DOM library and no ambient `@types` packages, so `setTimeout` returns `number` rather than `NodeJS.Timeout`. Check it with `npx tsc -p collections/react`.

| Number | Problem |
| --- | --- |
| 1 | [useDebouncedCallback (Debounced Typeahead)](./1-use-debounced-callback/description.md) |

`avocado add react "..."` still creates `.ts` starters. When adding a React problem, rename the generated files to `.tsx`, set the variant's `runner` to `typescript-react-vitest` in `metadata.json`, and add the jsdom environment comment to the test.
