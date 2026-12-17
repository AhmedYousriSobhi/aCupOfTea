#!/usr/bin/env python3
"""Memory echoes: a later use of a concept shows its one-line reminder on hover or tap (staged site only).

A page lists the concepts it teaches in its front matter:

    echoes:
      backfill: "slipping a small job into an idle gap without delaying a waiting big one"

The use that defines a term (the first one in **bold**, else the first one) is left alone, because the
page explains it there. Every other use, earlier mentions included, becomes `<span class="echo" tabindex="0" data-echo="...">backfill</span>`, which
`.docs/echoes.js` turns into a small card; a dotted underline marks it (`.docs/site.css`). So a
reader meets the reminder at the word, with no scrolling back and nothing to memorise.

Whole words only, case-insensitive, an optional plural "s". Never touched: fenced and indented
code, inline code, headings, links and images, raw HTML, math, URLs, tables, folder indexes.
At most MAX_PER_TERM echoes per term, and never two of the same term in one line.
Sources are never rewritten: the markup is added to the staged copy only.
"""
import html
import re

import yaml

MAX_PER_TERM = 4
MAX_TERMS = 8
MAX_SAY = 140
FENCE = re.compile(r"^\s*(```|~~~)")
MASK = re.compile(
    r"`[^`\n]*`"                                   # inline code
    r"|!?\[[^\]\n]*\]\([^)\n]*\)"                  # links and images
    r"|\[[^\]\n]*\]\[[^\]\n]*\]"                   # reference links
    r"|<[^>\n]+>"                                  # raw HTML tags
    r"|https?://[^\s)>\]]+"                        # bare URLs
    r"|\$[^$\n]+\$"                                # inline math
)


def problems(echoes):
    """A list of what is wrong with a front matter `echoes` value (empty when it is fine)."""
    if not isinstance(echoes, dict) or not echoes:
        return ["echoes must be a mapping of term: one-line reminder"]
    out = []
    if len(echoes) > MAX_TERMS:
        out.append(f"echoes lists {len(echoes)} terms; keep it to {MAX_TERMS} so the page stays calm")
    for term, say in echoes.items():
        if not isinstance(term, str) or not term.strip() or "\n" in term:
            out.append(f"echo term {term!r} must be one non-empty line")
        elif not isinstance(say, str) or not say.strip() or "\n" in say.strip():
            out.append(f"echo {term!r}: the reminder must be one non-empty line")
        elif len(say.strip()) > MAX_SAY:
            out.append(f"echo {term!r}: the reminder is {len(say.strip())} characters; keep it under {MAX_SAY}")
        elif re.search(r"[<>`]", say):
            out.append(f"echo {term!r}: no <, > or backticks in the reminder (it is shown as plain text)")
    return out


def from_front_matter(yaml_text):
    """The `echoes` mapping of a page's front matter, or None (also for YAML that does not parse)."""
    if "echoes" not in yaml_text:
        return None
    try:
        data = yaml.safe_load(yaml_text)
    except yaml.YAMLError:
        return None
    return data.get("echoes") if isinstance(data, dict) else None


def pattern(term):
    return re.compile(r"(?<![\w./#-])" + re.escape(term.strip()) + r"(?:s)?(?![\w-])", re.I)


def count_uses(body, term):
    """How many prose uses of `term` the body has (what echo would see), for the validator."""
    rx, n, fence = pattern(term), 0, False
    for line in body.split("\n"):
        if FENCE.match(line):
            fence = not fence
            continue
        if fence or not line.strip() or line.startswith(("#", "    ", "\t", "<", "$$", ":::", "[!", "|")):
            continue
        n += len(rx.findall(MASK.sub(lambda m: "\0" * len(m.group(0)), line)))
    return n


def _prose(lines):
    """(line number, masked line) for every line of prose: not code, headings, tables or raw HTML."""
    fence = False
    for n, line in enumerate(lines):
        if FENCE.match(line):
            fence = not fence
            continue
        if fence or not line.strip() or line.startswith(("#", "    ", "\t", "<", "$$", ":::", "[!", "|")):
            continue
        yield n, MASK.sub(lambda m: "\0" * len(m.group(0)), line)


def apply(page, text, echoes):
    """`text` with every use of each term except the defining one marked. Returns (text, number of echoes).

    The defining use is the first one in **bold**; with none in bold, the first use. Earlier mentions
    (a word met before the page explains it) get the reminder too.
    """
    if not echoes or problems(echoes):
        return text, 0
    if re.search(r"^## +Contents\b", text, re.M):   # a folder index: tables of page descriptions
        return text, 0
    lines = text.split("\n")
    rxs = {t: pattern(t) for t in echoes}
    # pass 1: where is each term defined?
    define = {}
    for n, masked in _prose(lines):
        for t, rx in rxs.items():
            for m in rx.finditer(masked):
                bold = masked[max(0, m.start() - 2):m.start()] == "**" and masked[m.end():m.end() + 2] == "**"
                if t not in define or (bold and not define[t][2]):
                    define[t] = (n, m.start(), bold)
    # pass 2: mark the other uses, one per term per line, at most MAX_PER_TERM per term
    done = {t: 0 for t in echoes}
    total = 0
    for n, masked in _prose(lines):
        edits = []
        for t, rx in rxs.items():
            if done[t] >= MAX_PER_TERM:
                continue
            m = next((x for x in rx.finditer(masked) if t in define and (n, x.start()) != define[t][:2]), None)
            if m:
                edits.append((m.start(), m.end(), echoes[t].strip()))
                done[t] += 1
        if not edits:
            continue
        edits.sort()
        line, out, last = lines[n], [], 0
        for a, b, say in edits:
            if a < last:
                continue
            out += [line[last:a],
                    '<span class="echo" tabindex="0" data-echo="%s">%s</span>' % (html.escape(say, quote=True), line[a:b])]
            last = b
            total += 1
        lines[n] = "".join(out) + line[last:]
    return "\n".join(lines), total
