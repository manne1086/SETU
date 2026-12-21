---
description: Tell the user who is waiting on this work and what to push
argument-hint: <F-number>
allowed-tools: Bash(python scripts/check_deps.py:*), Bash(git status:*), Bash(git log:*), Bash(git fetch:*)
---

# /handoff $ARGUMENTS

1. `git fetch` then `git status`: list unpushed commits and uncommitted files for this feature.
2. `python scripts/check_deps.py --blocking $ARGUMENTS`: list teammates waiting on it.
3. Tell the user: push the branch, open a PR, get the partner's review, then message each waiting teammate once it is merged.
4. Update `memory-bank/progress.md` (what works, what is half done, known bugs with file paths) and `activeContext.md` (next step).
