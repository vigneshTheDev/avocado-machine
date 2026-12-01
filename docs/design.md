# Avocado Machine: agreed design

## Problem library

- Problems belong to named collections such as `dsa` and `javascript`.
- Each problem has a permanent number within its collection and a directory such as `collections/dsa/35-binary-search/`.
- Each directory contains a shared `description.md`, `metadata.json`, and one directory per language variant. The current `ts/` directory contains `solution.test.ts`, `solution.template.ts`, `solution.ts`, and an `attempts/` archive once attempts have been saved. There is no reference solution file.
- `metadata.json` stores a runner and an independent SM-2 scheduling state for each language variant. The first supported runner is TypeScript/Vitest.
- Metadata and saved solutions are tracked in Git alongside the problem files.
- The existing LFU exercise moves into the `dsa` collection.

## Practice

- `avocado` opens the Ink application at a home screen with an in-app command line.
- `/practice` shows the available collections. Picking a collection opens its default practice list. `/practice dsa 15` opens a collection's 15-problem list directly. The equivalent shell form is `avocado practice dsa 15`.
- `avocado practice dsa` opens an Ink TUI showing up to three due reviews and three new problems. If one category has fewer than three, the other fills unused slots up to six total.
- `avocado practice dsa 15` shows up to 15 total problems, with due reviews first and new problems filling remaining slots.
- `avocado new dsa [count]` and `avocado review dsa [count]` show only new problems or due reviews, respectively, with three by default. The TUI has matching `/new` and `/review` commands, including collection picker forms without a collection. Search stays within the selected category.
- A review is due if its date is today or earlier in the local calendar. The oldest due reviews appear first, so overdue problems remain eligible. New problems follow in number order.
- The TUI groups due and new problems, supports keyboard navigation and search, and previews the description, due date, last grade, and test command.
- Search covers every eligible problem in the active collection, including those outside the initial suggested list. In `practice`, every problem is eligible; in `new` and `review`, only problems in the selected category are eligible. Matches from the suggested list remain in their due/new sections; other matches appear under **In current collection** with their review status.
- Pressing Enter shows the highlighted problem's solution path without changing its files. Pressing `a` explicitly starts a new attempt: it archives the current solution under that language variant's `attempts/` directory if it differs from the starter, then copies the starter template into `solution.ts`. The TUI does not launch an editor.
- Pressing `t` runs the highlighted problem's tests and shows their result without requiring a new attempt. Test execution does not update scheduling state.

## Completion and scheduling

- A solved problem is defined in [the glossary](../GLOSSARY.md). Each collection picker row and the active collection header show `12/75 solved`, using the entire collection regardless of search filters or practice mode.
- Solved progress is retained separately for each language variant. A problem counts once if any variant has been solved, and shared problems count in every collection containing them.
- Existing progress is seeded from the latest recorded grade: grades 3–5 qualify. Earlier successes overwritten by later failures are not reconstructed from Git history; another successful grade establishes solved progress going forward.
- After seeding, a successful grade preserves the solved achievement across later failed reviews. Running tests alone does not mark a problem solved. Explicitly resetting progress clears the affected solved achievements.
- `/done 35 5` in the TUI records recall grade 5 for problem 35's TypeScript variant in the active collection. It can grade any valid problem in that collection, including one outside the displayed list. The equivalent shell command is `avocado done dsa 35 5`; it can grade a valid problem in that collection without reopening the TUI. Future language variants keep separate grades and schedules.
- Grades are integers from 0 through 5. Scheduling metadata changes only when a grade is submitted; selecting, editing, and running tests do not change it. A grade is not gated on test success.
- SM-2 uses its ease-factor calculation and review intervals of 1 day, 6 days, then the prior interval multiplied by the ease factor. A grade below 3 restarts the interval sequence and schedules tomorrow, with no same-day repeat.
- Due dates use local calendar days.

## Adding problems

- `avocado add dsa "Binary Search"` assigns the next permanent number and scaffolds the required files with the TypeScript/Vitest runner by default.
- The scaffold contains a description stub, a pending Vitest test, and starter and solution files ready to fill in.
- The CLI works from this repository directory, where the problem library lives.
