# Teammate dependencies

Owners and prerequisites live in `scripts/deps.json`; the human-readable plan is `docs/PLAN.md`.

- Start every feature with `python scripts/check_deps.py <F-number>`. If it reports BLOCKED, stop and tell the user which teammate must push and merge which file. Do not recreate that file yourself.
- Code against `docs/INTERFACES.md` and a mock until the real contract or API lands.
- If your change alters a signature or response shape, update `docs/INTERFACES.md` in the same PR and name the consumer.
- When a feature is merged, run `python scripts/check_deps.py --blocking <F-number>` and tell the user who can now unblock.
- A new file path that another feature needs must be added to `scripts/deps.json` in the same PR.
