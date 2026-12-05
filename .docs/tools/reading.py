"""Reading time of a page body: the words a reader reads, at 200 a minute.

One place for the rule, used by generate_index.py (the site's "N min read" and
Start here) and page_scaffold.py (new_page.py --check). No third-party imports,
so page_scaffold stays free of PyYAML.

Not counted: fenced code, Markdown images (inline `![alt](src)` and reference
`![alt][ref]`) and <img> tags. Alt text describes a picture for screen readers
and is not read on the page; a long description must not make the page look
longer. Ordinary links keep their text.
"""
import math
import re

WORDS_PER_MIN = 200

FENCE_RE = re.compile(r"^(```|~~~).*?^\1[^\n]*$", re.DOTALL | re.MULTILINE)
IMAGE_RE = re.compile(
    r"!\[[^\]]*\]\([^)]*\)"      # ![alt](src 'title' or ':size=WxH')
    r"|!\[[^\]]*\]\[[^\]]*\]"    # ![alt][ref]
    r"|<img\b[^>]*>",            # <img src=... alt="...">
    re.IGNORECASE)


def body_words(body):
    """Words a reader reads in a page body."""
    return len(IMAGE_RE.sub(" ", FENCE_RE.sub(" ", body)).split())


def reading_minutes(body):
    """Whole minutes at 200 words a minute, at least 1."""
    return max(1, math.ceil(body_words(body) / WORDS_PER_MIN))
