---
description: Build one feature (F-number) on a branch with tests, review and commit
argument-hint: <F-number or description>
---

# /new-feature $ARGUMENTS

1. Find the feature in `scripts/deps.json` and `docs/PLAN.md`; restate "done when" in one or two lines.
2. Run `python scripts/check_deps.py <F-number>`. If BLOCKED, stop and say who to ask (`.claude/rules/dependencies.md`).
3. Confirm the git account (`git config user.email`) and branch `<account>/<short-name>` off fresh `origin/main`.
4. Implement against `docs/INTERFACES.md`. Edit only files you own; shared hotspots take one-line additions.
5. Write tests per `.claude/rules/testing.md` and run them.
6. Review your diff for secrets, personal data on-chain, and duplicated logic.
7. Commit per `.claude/rules/commit-style.md`. Update `memory-bank/progress.md` and `ROADMAP.md` if a version item is done.
8. Run `/handoff`, summarize in plain English, and wait for approval before pushing.
