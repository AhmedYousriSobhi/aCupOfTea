#!/usr/bin/env python3
"""Add a dated entry to the top of journal/README.md.

    python3 .docs/tools/journal.py "What surprised me today" "Two or three sentences."
    cupctl journal add "What surprised me today"      (asks for the text)

The newest entry comes first. Nothing already written is changed.
"""
import datetime
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGE = os.path.join(ROOT, "journal", "README.md")
ENTRY = re.compile(r"^# \d{1,2} [A-Z][a-z]{2} \d{4} - ", re.M)


def add(page, title, text, day):
    """The page with a new entry above the others."""
    title, text = " ".join(title.split()), text.strip()
    if not title or not text:
        raise ValueError("an entry needs a title and some text")
    heading = f"{day.day} {day:%b %Y} - {title}"
    if f"# {heading}\n" in page:
        raise ValueError("this entry is already there")
    slug = re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", heading.lower()))
    page = re.sub(r"^(?=- \[\d{1,2} [A-Z][a-z]{2} \d{4} - )", lambda _: f"- [{heading}](#{slug})\n", page, count=1, flags=re.M)
    m = ENTRY.search(page)
    at = m.start() if m else len(page)
    return page[:at] + f"# {heading}\n{text}\n\n" + page[at:]


def main(argv):
    if not argv or argv[0].startswith("-"):
        sys.exit(__doc__)
    text = " ".join(argv[1:]) or input("What happened? (a few sentences)\n> ")
    with open(PAGE, encoding="utf-8") as f:
        page = f.read()
    try:
        page = add(page, argv[0], text, datetime.date.today())
    except ValueError as e:
        sys.exit(f"journal: {e}")
    with open(PAGE, "w", encoding="utf-8") as f:
        f.write(page)
    print("added to journal/README.md")


if __name__ == "__main__":
    main(sys.argv[1:])
