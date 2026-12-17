#!/usr/bin/env python3
"""Pinned context strip: while a reader is inside a section, a thin line under the top bar repeats the 2-3 facts it leans on.

A page lists them in its front matter, a mapping of heading id to one line:

    context:
      the-slurm-architecture-at-a-glance: "slurmctld decides · slurmdbd remembers · slurmd runs jobs"

The heading id is the one Docsify gives an h2-h4 heading (lowercase, punctuation dropped, spaces to dashes). The
staged copy gets one hidden `<div class="ctx-data" data-section="..." data-text="...">` per entry at the top of the
page (attribute values escaped, so no script can ride along); `.docs/context-strip.js` reads them and shows the
strip with textContent only while the reading line is inside that section. Sources are never rewritten.
"""
import html
import re

import yaml

MAX_SECTIONS = 6
MAX_TEXT = 120
FENCE = re.compile(r"^\s*(```|~~~)")
HEAD = re.compile(r"^(#{2,4}) +(.+?)\s*#*\s*$")


def heading_id(text):
    """The id Docsify gives a heading (same rule as stage_site.docsify_slug)."""
    t = re.sub(r"<[^>]+>", "", text.strip().lower())
    t = re.sub(r"[ -⁯⸀-⹿\\'!\"#$%&()*+,./:;<=>?@\[\]^`{|}~’]", "", t)
    return re.sub(r"\s", "-", t)


def heading_ids(body):
    """The ids of the h2-h4 headings of a page body (fenced code skipped), with Docsify's -1, -2 suffix for repeats."""
    seen, out, fence = {}, [], False
    for line in body.split("\n"):
        if FENCE.match(line):
            fence = not fence
            continue
        m = None if fence else HEAD.match(line)
        if m:
            base = heading_id(m.group(2))
            n = seen.get(base, 0)
            seen[base] = n + 1
            out.append(base if n == 0 else "%s-%d" % (base, n))
    return out


def problems(context):
    """A list of what is wrong with a front matter `context` value (empty when it is fine)."""
    if not isinstance(context, dict) or not context:
        return ["context must be a mapping of heading id: one-line facts"]
    out = []
    if len(context) > MAX_SECTIONS:
        out.append(f"context lists {len(context)} sections; keep it to {MAX_SECTIONS} so the strip stays calm")
    for key, text in context.items():
        if not isinstance(key, str) or not key.strip():
            out.append(f"context key {key!r} must be a heading id")
        elif not isinstance(text, str) or not text.strip() or "\n" in text.strip():
            out.append(f"context {key!r}: the facts must be one non-empty line")
        elif len(text.strip()) > MAX_TEXT:
            out.append(f"context {key!r}: the line is {len(text.strip())} characters; keep it under {MAX_TEXT}")
        elif re.search(r"[<>`]", text):
            out.append(f"context {key!r}: no <, > or backticks (it is shown as plain text)")
    return out


def unknown_ids(context, body):
    """Keys of `context` that are not the id of an h2-h4 heading of the body."""
    ids = set(heading_ids(body))
    return [k for k in context if k not in ids]


def from_front_matter(yaml_text):
    """The `context` mapping of a page's front matter, or None (also for YAML that does not parse)."""
    if "context" not in yaml_text:
        return None
    try:
        data = yaml.safe_load(yaml_text)
    except yaml.YAMLError:
        return None
    return data.get("context") if isinstance(data, dict) else None


def render(context, body=None):
    """The hidden data block for the staged page ('' when `context` is missing, invalid or points at no heading)."""
    if not context or problems(context):
        return ""
    keys = [k for k in context if body is None or k in set(heading_ids(body))]
    if not keys:
        return ""
    rows = ['<div class="ctx-data" hidden data-section="%s" data-text="%s"></div>'
            % (html.escape(k, quote=True), html.escape(context[k].strip(), quote=True)) for k in keys]
    return "\n".join(rows) + "\n"
