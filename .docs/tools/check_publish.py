#!/usr/bin/env python3
"""Check that everything in the staged site would really be published.

The deploy action (peaceiris/actions-gh-pages) runs `git add --all` in the publish folder, so a
`.gitignore` inside it silently drops the files it matches (that once removed the search index from
the live site). This runs the same `git add --all` against a throw-away git dir and fails when a
file of the staged site would be left out, or when a file the site cannot work without is missing.

    python3 .docs/tools/stage_site.py --out _site && python3 .docs/tools/check_publish.py _site
"""
import os
import subprocess
import sys
import tempfile

REQUIRED = [
    "index.html", "sw.js", ".nojekyll",
    ".docs/index-titles.json", ".docs/index-body.json", ".docs/search.js",
]


def on_disk(site):
    found = set()
    for base, dirs, files in os.walk(site):
        dirs[:] = [d for d in dirs if d != ".git"]
        for f in files:
            found.add(os.path.relpath(os.path.join(base, f), site).replace(os.sep, "/"))
    return found


def tracked(site):
    """Files `git add --all` would publish from `site` (no global ignore file, like CI)."""
    env = dict(os.environ, GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_SYSTEM=os.devnull)
    with tempfile.TemporaryDirectory() as gd:
        base = ["git", f"--git-dir={gd}", f"--work-tree={site}"]
        subprocess.run(["git", f"--git-dir={gd}", "init", "-q"], check=True, env=env)
        subprocess.run(base + ["add", "--all"], check=True, env=env)
        out = subprocess.run(base + ["ls-files", "-z"], check=True, env=env, capture_output=True, text=True).stdout
    return {p for p in out.split("\0") if p}


def problems(site, written=None):
    """Messages for dropped and missing files. `written` is only for tests (staged files created later)."""
    disk = on_disk(site) | set(written or ())
    pub = tracked(site)
    msgs = [f"dropped by git add --all (an ignore rule in the staged site?): {p}" for p in sorted(disk - pub)]
    msgs += [f"missing from the staged site: {p}" for p in REQUIRED if p not in disk]
    return msgs


def main(argv):
    if len(argv) != 2 or not os.path.isdir(argv[1]):
        print(__doc__)
        return 2
    site = os.path.abspath(argv[1])
    msgs = problems(site)
    for m in msgs:
        print("[error]", m)
    if not msgs:
        print(f"[ok] all {len(on_disk(site))} staged files would be published")
    return 1 if msgs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
