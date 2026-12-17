#!/usr/bin/env python3
"""Keep note: an optional two-line "hold onto / fine to forget" note under a page's title (staged site only).

Strictly opt-in and written by hand, one short sentence each, in the page's front matter:

    keep: "the order of the three steps, not the flags"
    forget: "every option name; the man page lists them"

Either one alone is valid. It is never a routine block: a page without these keys shows nothing, and
the sentences are the author's own for that page. The staged copy renders them as a quiet note under the
meta line; the source Markdown is not rewritten, so GitHub shows nothing for it.
"""
import html

import yaml

MAX_LEN = 140
KEYS = (("keep", "Hold onto"), ("forget", "Fine to forget"))
BAD = "<>`"


def problems(data):
    """A list of what is wrong with the `keep` / `forget` values of a front matter mapping."""
    out = []
    for key, _ in KEYS:
        if key not in data:
            continue
        v = data[key]
        if not isinstance(v, str) or not v.strip() or "\n" in v.strip():
            out.append(f"{key} must be one non-empty line of plain text")
        elif len(v.strip()) > MAX_LEN:
            out.append(f"{key} is {len(v.strip())} characters; keep it under {MAX_LEN}")
        elif any(c in v for c in BAD):
            out.append(f"{key}: no <, > or backticks (it is shown as plain text)")
    return out


def from_front_matter(yaml_text):
    """{'keep': ..., 'forget': ...} with only the valid, present keys (also {} for YAML that does not parse)."""
    if "keep" not in yaml_text and "forget" not in yaml_text:
        return {}
    try:
        data = yaml.safe_load(yaml_text)
    except yaml.YAMLError:
        return {}
    if not isinstance(data, dict) or problems(data):
        return {}
    return {k: data[k].strip() for k, _ in KEYS if k in data}


def render(note, mark=""):
    """The note as a block of raw HTML ('' when there is nothing to show). `mark` is the staged-block comment."""
    rows = "".join(
        f'<div><span class="keep-label">{label}</span> {html.escape(note[key])}</div>'
        for key, label in KEYS if note.get(key))
    if not rows:
        return ""
    return (f"{mark}\n" if mark else "") + f'<div class="keep-note">{rows}</div>\n'
