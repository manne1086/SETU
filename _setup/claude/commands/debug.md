---
description: Fix a bug with reproduction, root cause, minimal fix and a regression test
argument-hint: <bug description>
---

# /debug $ARGUMENTS

1. Reproduce first (failing test, `npx hardhat test`, or the page on the local chain). Do not change code before you see it fail.
2. State the root cause in one or two sentences.
3. Make the minimal fix; no unrelated refactors.
4. Add a regression test that fails without the fix, then run the area's tests.
5. Commit with type `fix` and the cause in the body. Add a line to `memory-bank/progress.md`.
