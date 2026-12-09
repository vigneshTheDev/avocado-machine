# useDebouncedCallback (Debounced Typeahead) (Medium)

A typeahead search box should not query the server on every keystroke. Typing `react` quickly should send one search for `"react"`, not five searches for `"r"`, `"re"`, `"rea"`, and so on.

Implement the React hook `useDebouncedCallback(callback, delayMs)`. It returns a function that accepts the same arguments as `callback`. Calling it schedules `callback` to run `delayMs` milliseconds later with those arguments. Each new call during the wait cancels the scheduled call and starts a new wait, so only the last call in a burst runs.

The hook must also behave correctly across renders:

- The returned function keeps the same identity across re-renders while `delayMs` is unchanged, so it is safe in dependency arrays and as a prop.
- When the component re-renders with a new `callback` during a wait, the pending call runs the newest `callback`. Receiving a new `callback` does not restart the wait.
- Unmounting cancels any pending call.

Assume `delayMs` is a non-negative number. Leading-edge calls, a maximum wait, and `cancel`/`flush` helpers are out of scope. The tests do not specify what happens to a pending call when `delayMs` changes.

Example:

```tsx
function Search({search}: {search: (query: string) => void}) {
  const debouncedSearch = useDebouncedCallback(search, 300);
  return <input onChange={event => debouncedSearch(event.target.value)} />;
}
```
