# Git workflow (four contributors)

- Each person commits only their own work from their own GitHub account. Before the first commit of a session run `git config user.email` and check it matches the account you are using.
- Branches: `<account>/<short-name>`, for example `sohan/case-registry`. Never commit directly to `main`; PR with one review from your phase partner.
- Small commits, Conventional Commits (see `commit-style.md`). No empty or padding commits, no backdating, no history rewrites on shared branches.
- Rebase on `origin/main` before starting work and before opening a PR. Merge to `main` at least twice a day.
- Never force-push or delete branches or tags without explicit confirmation.
- Tag `chain-start` marks the last commit before on-chain work. Never move it.
- Do not push without the user's approval. After a push or PR, watch CI with Monitor and report every terminal state.
