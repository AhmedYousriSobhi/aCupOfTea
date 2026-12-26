#!/usr/bin/env python3
"""Story hook: how Ari, behind the bar on the home page, tells a page as a story (.docs/ari-bar.js).

Strictly opt-in and written by hand, in the front matter of a page that opens on a real incident:

    story:
      hook: "the node that passed every check and still couldn't reach half the cluster"
      tell: "Same rack and same switch as a neighbour that worked. He tried another port and a new cable."
      terms: [VLAN, subnet, netmask]

`hook` finishes the sentence "Did you hear about ...", so it starts in lower case and has no full stop.
`tell` is what Ari says to "what happened?": one or two sentences that stop before the answer.
`terms` (optional) are the words a reader may ask about and get this story for, so each one must be used
on the page. The source Markdown is not rewritten, and GitHub shows nothing for it.
"""
import html
import json
import re

import yaml

KEYS = {"hook", "tell", "terms"}
MAX_HOOK = 110
MAX_TELL = 220
MAX_TERMS = 8
BAD = re.compile(r"[<>`{}]")


def problems(story):
    """A list of what is wrong with a front matter `story` value (empty when it is fine)."""
    if not isinstance(story, dict):
        return ["story must be a mapping with hook and tell (and optional terms)"]
    out = [f"story: unknown key {k!r}" for k in story if k not in KEYS]
    for key, limit in (("hook", MAX_HOOK), ("tell", MAX_TELL)):
        v = story.get(key)
        if not isinstance(v, str) or not v.strip() or "\n" in v.strip():
            out.append(f"story {key} must be one non-empty line")
        elif len(v.strip()) > limit:
            out.append(f"story {key} is {len(v.strip())} characters; keep it under {limit}")
        elif BAD.search(v):
            out.append(f"story {key}: no <, >, braces or backticks (it is shown as plain text)")
        elif key == "hook" and (v.strip()[-1] in ".?!" or not v.strip()[0].islower()):
            out.append('story hook finishes "Did you hear about ...": start in lower case, no mark at the end')
        elif key == "tell" and len(re.findall(r"[.?!](?=\s|$)", v)) > 2:
            out.append("story tell is more than two sentences; Ari never says more than two")
    terms = story.get("terms", [])
    if not isinstance(terms, list) or not all(isinstance(t, str) and t.strip() for t in terms):
        out.append("story terms must be a list of words")
    elif len(terms) > MAX_TERMS:
        out.append(f"story lists {len(terms)} terms; keep it to {MAX_TERMS}")
    return out


def unused_terms(story, body):
    """The terms the page never uses: Ari would promise something that is not there."""
    return [t for t in story.get("terms", [])
            if not re.search(r"(?<!\w)" + re.escape(t) + r"(?:s|es)?(?!\w)", body, re.I)]


def from_front_matter(yaml_text):
    """The `story` mapping of a page's front matter, or None (also for YAML that does not parse)."""
    if "story:" not in yaml_text:
        return None
    try:
        data = yaml.safe_load(yaml_text)
    except yaml.YAMLError:
        return None
    story = data.get("story") if isinstance(data, dict) else None
    if story is None or problems(story):
        return None
    return {"hook": story["hook"].strip(), "tell": story["tell"].strip(), "terms": story.get("terms", [])}


def bar_attribute(stories):
    """data-stories for <div id="ari-bar">: [[route, hook], ...], so Ari can open with one before fetching anything."""
    if not stories:
        return ""
    pairs = [["/" + p[:-3], s["hook"]] for p, s in sorted(stories.items())]
    return ' data-stories="%s"' % html.escape(json.dumps(pairs, ensure_ascii=False, separators=(",", ":")), quote=True)
