# Commit messages

Format: `type(scope): summary` (imperative, under 50 chars). Types: feat, fix, refactor, chore, docs, test, perf.
Scopes: `contracts`, `chain-api`, `siwe`, `anchor`, `verify`, `freeze`, `indexer`, `ui`, `ci`, `docs`, `deps`.
Add 1 to 3 body lines saying why.

Examples
- `feat(contracts): add FreezeRequestManager state machine`
- `fix(chain-api): sort keys before hashing the report`

Stage specific files, never a blind `git add .`. Review `git diff` first. Run the tests for the area you touched (see `testing.md`) before committing.
