---
description: Review and commit current changes, no push
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git add:*), Bash(git commit:*), Bash(git log:*), Bash(git config user.email:*)
---

# /commit

1. `git config user.email` must match the account the user is working as; if not, stop.
2. Review `git status` and `git diff`; scan for keys, tokens and personal data.
3. Run the tests for the touched area (`.claude/rules/testing.md`).
4. Stage the relevant files and commit per `.claude/rules/commit-style.md`. Do not push.
