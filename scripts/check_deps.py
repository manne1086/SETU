#!/usr/bin/env python3
"""Check whether the work a feature depends on has been pushed to origin/main.

Usage:
  python scripts/check_deps.py F5        # check one feature before starting it
  python scripts/check_deps.py --summary # status of every feature (run at session start)
  python scripts/check_deps.py --blocking F3  # who is waiting on this feature's output
Exit code 1 means a hard dependency is missing.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEPS = json.loads((ROOT / "scripts" / "deps.json").read_text(encoding="utf-8"))
REF = "origin/main"


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)


def on_main(path):
    return git("cat-file", "-e", f"{REF}:{path}").returncode == 0


def status(key):
    art = DEPS["artifacts"][key]
    return on_main(art["path"]), art


def check(fid):
    feat = DEPS["features"].get(fid)
    if not feat:
        print(f"Unknown feature {fid}. Known: {', '.join(DEPS['features'])}")
        return 2
    missing_hard, missing_soft = [], []
    for key in feat["needs"]:
        ok, art = status(key)
        if not ok:
            missing_hard.append((key, art))
    for key in feat.get("soft_needs", []):
        ok, art = status(key)
        if not ok:
            missing_soft.append((key, art))
    print(f"{fid} {feat['name']} (owner: {feat['owner']})")
    if not missing_hard and not missing_soft:
        print("  READY: every dependency is on origin/main.")
        return 0
    for key, art in missing_hard:
        print(f"  BLOCKED: {art['path']} is not on {REF}. ASK {art['owner'].upper()} TO PUSH AND MERGE IT.")
    for key, art in missing_soft:
        print(f"  NOT YET: {art['path']} missing; work against a mock or local Hardhat, and ask {art['owner']} when it lands.")
    return 1 if missing_hard else 0


def blocking(fid):
    produced = [k for k, a in DEPS["artifacts"].items()
                if a["owner"] == DEPS["features"][fid]["owner"]]
    waiting = [(f, d) for f, d in DEPS["features"].items()
               if d["owner"] != DEPS["features"][fid]["owner"]
               and set(d["needs"] + d.get("soft_needs", [])) & set(produced)]
    for f, d in waiting:
        print(f"  {d['owner']} waits on your work for {f} {d['name']}. Push, open a PR and tell them when it is merged.")


def main():
    fetch = git("fetch", "origin", "--quiet")
    if fetch.returncode != 0:
        print(f"WARNING: git fetch failed, results may be stale: {fetch.stderr.strip()}")
    args = sys.argv[1:]
    if not args or args[0] == "--summary":
        print(f"Dependency status against {REF}:")
        for fid in DEPS["features"]:
            check(fid)
        return 0
    if args[0] == "--blocking" and len(args) > 1:
        blocking(args[1])
        return 0
    return check(args[0])


if __name__ == "__main__":
    sys.exit(main())
