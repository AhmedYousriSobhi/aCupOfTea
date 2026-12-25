#!/usr/bin/env python3
"""Build the publishable copy of the site (the "staging copy").

Copies the repo to --out, then in the COPY only:
  * strips YAML front matter from every page (LF or CRLF), so Docsify
    rendering and its search index stay clean;
  * puts the reading time ("6 min read") under the title of every content page
    (not the homepage and not folder indexes with a "## Contents" list);
  * links the first use of each glossary term on a page to its entry (glossary_links.py);
  * puts a "Mentioned in" list (the pages that link to this one, backlinks.py) at the end of each page;
  * puts a one-line "Read first / See also / Read next" strip under the title of pages
    that have relations, from
    .docs/generated/related.json (run generate_index.py first);
  * writes a readable page next to every code file and notebook
    (name.py -> name.py.md, the address a Docsify link asks for; code_pages.py);
  * writes sitemap.xml, feed.xml (Atom, the newest pages added) and robots.txt (feeds.py);
  * writes a share page (title and summary as Open Graph tags, then a redirect)
    at each page's folder address so link previews differ per page
    (share_pages.py);
  * writes .docs/last-updated.json (page -> date of its last git commit) for
    the page footer, when the checkout has git history;
  * fills the homepage block between <!-- recent:start --> and <!-- recent:end -->
    with the pages most recently added (git history, renames excluded);
  * writes .docs/index-titles.json and .docs/index-body.json (build_search_index.py) so the site search
    loads one file instead of fetching every page;
  * writes sw.js (the read-offline service worker) at the site root from
    .docs/sw-template.js, versioned with the git commit so each deploy gets a
    new cache; it has to sit at the root to control every page.
  * writes a lossless WebP next to each PNG, points page images at it and gives them
    width and height (webp_images.py);
  * joins the local scripts that load before Docsify into one .docs/site.js
    (index.html in the repo keeps them separate, so a local preview needs no build);
  * losslessly recompresses PNG and JPEG images (optimize_images.py; skipped
    when Pillow is not installed).
Source files are never modified. Local `docsify serve` on the repo itself
shows neither the stripping nor the related-pages strip; serve --out to see them.

Usage: python3 .docs/tools/stage_site.py --out _site [--src PATH]
"""
import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_search_index import build as build_search_index  # noqa: E402
from code_pages import write_code_pages  # noqa: E402
from common import list_pages, split_front_matter, submodule_paths  # noqa: E402
from generate_index import reading_time_min  # noqa: E402
from share_pages import DEFAULT_BASE, write_share_pages  # noqa: E402
from optimize_images import optimize_tree  # noqa: E402
import feeds  # noqa: E402
import backlinks  # noqa: E402
import echoes  # noqa: E402
import keep_note  # noqa: E402
import story_hook  # noqa: E402
import context_strip  # noqa: E402
import glossary_links  # noqa: E402
from webp_images import convert_tree  # noqa: E402

MARKER = ".stage-site"
# Pages of the local authoring tools: they only work next to the local server (new_page.py --gui),
# so they stay out of the published site.
# A local run also skips .claude (Claude Code settings, worktrees, local skills): not site content.
# .gitignore: the deploy action honours it, which silently dropped the generated search index files
LOCAL_ONLY = {".docs/tools/page_gui.html", ".gitignore"}
RELATED_MARK = "<!-- related-block -->"
RECENT_RE = re.compile(r"<!-- recent:start -->.*?<!-- recent:end -->", re.S)
RECENT_COUNT = 6
NOT_RECENT = {"README.md", "SPEC.md", "CLAUDE.md"}
# folders made by splitting a page that was already here: new files, but nothing new to read
SPLIT_FOLDERS = ("fields/system-administration/linux-basics/linux-administration/",)
INDEX_RE = re.compile(r"^## +Contents\s*$", re.M)
SW_TEMPLATE = ".docs/sw-template.js"
# local scripts/stylesheets and pinned CDN files that index.html loads (the offline shell)
ASSET_RE = re.compile(r'<(?:script|link)\b[^>]*?\b(?:src|href)="((?:\./|https://cdn\.jsdelivr\.net/)[^"]+)"')


TOP_LINKS = 2  # links per group in the strip under the title; the rest of a page's relations go to the end
TOC_RE = re.compile(r"^#{1,3} +table of contents?\s*$", re.I)


def esc_html(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")


def render_related(block):
    """One line under the title: read first and read next (at most TOP_LINKS links each).
    'See also' goes to the end of the page (render_see_also)."""
    groups = []
    for key, label in (("prerequisites", "Read first"), ("required_by", "Read next")):
        items = (block.get(key) or [])[:TOP_LINKS]
        if items:
            links = ", ".join(f"[{i['title']}](/{i['path']})" for i in items)
            groups.append(f"**{label}:** {links}")
    if not groups:
        return ""
    return "\n".join([RELATED_MARK, '<div class="related-strip">', "", "  \u00b7  ".join(groups), "", "</div>", ""])


def render_see_also(block, summaries):
    """'See also' list for the end of the page, with each page's one-line summary."""
    items = block.get("related") or []
    if not items:
        return ""
    lines = [RELATED_MARK, '<div class="see-also">', "", "**See also**", ""]
    for i in items:
        line = f"- [{i['title']}](/{i['path']})"
        if summaries.get(i["path"]):
            line += f" \u2014 {summaries[i['path']]}"
        lines.append(line)
    return "\n".join(lines + ["", "</div>", ""])


def folder_name(root, folder):
    """A folder's menu name: its README's sidebar_group, else the H1 text after the last hyphen
    (a trailing '- Overview' dropped); '' without a README."""
    try:
        with open(os.path.join(root, folder, "README.md"), encoding="utf-8") as f:
            text = f.read()
    except OSError:
        return ""
    m = re.search(r"^sidebar_group:\s*(.+?)\s*$", text.split("\n---", 1)[0] if text.startswith("---") else "", re.M)
    if m:
        return m.group(1).strip("'\"")
    m = re.search(r"^# +(.+?)\s*#*\s*$", text, re.M)
    if not m:
        return ""
    h1 = re.sub(r"\s+[-\u2013\u2014]\s+Overview$", "", m.group(1).strip(), flags=re.I)
    return h1.rsplit("-", 1)[-1].strip()


PALACE = ".docs/generated/palace.json"
MAP_ROUTE = ".docs/generated/explore/map"


def palace_routes(root):
    """The routes of the pages drawn in the palace on Explore > Map (empty if it is not built)."""
    try:
        with open(os.path.join(root, PALACE), encoding="utf-8") as f:
            return {p[3] for p in json.load(f)["pages"]}
    except (OSError, ValueError, KeyError, IndexError, TypeError):
        return set()


def render_breadcrumb(path, root, in_palace=False):
    """'Fields / Schedulers' above the title, each part linking to its folder index, then
    'Find in the palace' (the Map opened in this page's room, its card marked) for a page on the Map."""
    parts = path.split("/")[:-1]
    if path.endswith("/README.md"):
        parts = parts[:-1]
    crumbs = []
    for n in range(1, len(parts) + 1):
        folder = "/".join(parts[:n])
        name = folder_name(root, folder) or parts[n - 1].replace("-", " ").title()
        crumbs.append(f'<a href="#/{folder}/">{esc_html(name)}</a>')
    if not crumbs:
        return ""
    pin = ""
    if in_palace:
        route = path[:-3]
        pin = (f' <a class="palace-pin" href="#/{MAP_ROUTE}?from={urllib.parse.quote(route, safe="/")}">'
               '\U0001F4CD Find in the palace</a>')
    return f'{RELATED_MARK}\n<nav class="crumbs" aria-label="Breadcrumb">{" / ".join(crumbs)}{pin}</nav>\n'


LAB_LINK_RE = re.compile(r"\[[^\]]*\]\([^)]*/labs/[a-z0-9-]+\.html#embed[^)]*\)")


def docsify_slug(text):
    """The id Docsify gives a heading (lowercase, punctuation dropped, spaces to dashes)."""
    t = re.sub(r"<[^>]+>", "", text.strip().lower())
    t = re.sub(r"[\u2000-\u206F\u2E00-\u2E7F\\'!\"#$%&()*+,./:;<=>?@\[\]^`{|}~\u2019]", "", t)
    return re.sub(r"\s", "-", t)


def render_lab_line(path, body, labs):
    """For a page whose front matter lists `labs`: 'Interactive lab: <heading>' under the title, linking to the
    heading that sits above the page's first lab card ('' when there is none)."""
    if not labs:
        return ""
    m = LAB_LINK_RE.search(body)
    if not m:
        return ""
    heads = [h for h in re.finditer(r"^#{2,4} +(.+?)\s*#*\s*$", body[:m.start()], re.M)]
    if not heads:
        return ""
    title = heads[-1].group(1).strip()
    shown = re.sub(r"^Try it:\s*", "", title)
    href = "#/" + path[:-3] + "?id=" + docsify_slug(title)
    return f'{RELATED_MARK}\n<div class="lab-line">Interactive lab: <a href="{esc_html(href)}">{esc_html(shown)}</a></div>\n'


def render_meta(path, body, meta, updated):
    """Under the title: 'Intermediate · Guide · 7 min read · Updated 13 Nov 2026' and tag chips;
    '' for the root docs and folder indexes."""
    if path in NOT_RECENT or (path.endswith("README.md") and INDEX_RE.search(body)):
        return ""
    bits = []
    if meta.get("level"):
        bits.append(meta["level"].capitalize())
    kind = meta.get("type")
    kind = kind[0] if isinstance(kind, list) and kind else kind
    if kind and kind != "note":
        bits.append(kind.capitalize())
    bits.append(f"{reading_time_min(body)} min read")
    if updated:
        bits.append("Updated " + time.strftime("%-d %b %Y", time.strptime(updated, "%Y-%m-%d")))
    out = f'{RELATED_MARK}\n<div class="reading-time">{" \u00b7 ".join(esc_html(b) for b in bits)}</div>\n'
    tags = meta.get("tags") or []
    if tags:
        chips = " ".join(f'<a class="chip" href="#/.docs/generated/explore/tags/{esc_html(t)}">{esc_html(t)}</a>'
                         for t in tags)
        out += f'{RELATED_MARK}\n<div class="tag-chips">{chips}</div>\n'
    return out


ANCHOR_ITEM_RE = re.compile(r"^\s*(?:[-*+]|\d+[.)])\s+\[[^\]]+\]\(#[^)\s]+\)\s*$")


def drop_anchor_list(lines):
    """A bare list that only links to the page's own sections (4+ items), before the first ## heading."""
    fence, i, first_h2 = False, 0, len(lines)
    for n, line in enumerate(lines):
        if line.lstrip().startswith(("```", "~~~")):
            fence = not fence
        if not fence and re.match(r"## ", line):
            first_h2 = n
            break
    while i < first_h2:
        if ANCHOR_ITEM_RE.match(lines[i].rstrip("\r\n")):
            j = i
            while j < len(lines) and ANCHOR_ITEM_RE.match(lines[j].rstrip("\r\n")):
                j += 1
            if j - i >= 4 and j <= first_h2:
                k = j
                while k < len(lines) and not lines[k].strip():
                    k += 1
                if k < len(lines) and re.fullmatch(r"(-{3,}|\*{3,}|_{3,})", lines[k].strip()):
                    j = k + 1  # the rule that closed the list goes with it
                return "".join(lines[:i] + lines[j:])
            i = j
        else:
            i += 1
    return "".join(lines)


def drop_toc(path, text):
    """Staged copy only: remove a page's hand-written 'Table of contents' section (the heading and
    the list under it), or a bare list of links to its own sections. The site shows the page outline on wide screens and the section list in the
    menu on narrow ones. The source file keeps it, so GitHub still shows it. Folder READMEs keep theirs."""
    if path.endswith("README.md"):
        return text
    lines = text.splitlines(keepends=True)
    fence, start = False, None
    heads = 0
    for i, line in enumerate(lines):
        if line.lstrip().startswith(("```", "~~~")):
            fence = not fence
        if not fence and re.match(r"#{1,6} ", line):
            heads += 1
            if start is None and TOC_RE.match(line.rstrip("\r\n")):
                start = i
    if heads < 4:
        return text
    if start is None:
        return drop_anchor_list(lines)
    end = len(lines)
    for j in range(start + 1, len(lines)):
        ln = lines[j].strip()
        if re.match(r"#{1,6} ", lines[j]) or re.fullmatch(r"(-{3,}|\*{3,}|_{3,})", ln):
            end = j
            break
        if ln and not re.match(r"([-*+]|\d+[.)]) |\s", lines[j]):
            return text  # prose, not just a link list: leave it
    if end < len(lines) and re.fullmatch(r"(-{3,}|\*{3,}|_{3,})", lines[end].strip()):
        end += 1  # the rule that closed the list goes with it
    return "".join(lines[:start] + lines[end:])


def put_related(text, strip, before="", end=""):
    """Insert `strip` right under the page's first # heading (at the top when there is none),
    `before` (the breadcrumb) just above that heading and `end` at the end of the page."""
    if not (strip or before or end):
        return text
    lines = text.splitlines(keepends=True)
    nl = "\r\n" if lines and lines[0].endswith("\r\n") else "\n"
    fence = False
    out = None
    for i, line in enumerate(lines):
        if line.lstrip().startswith(("```", "~~~")):
            fence = not fence
        if not fence and line.startswith("# "):
            head = "".join(lines[:i])
            if before:
                head += before.replace("\n", nl) + nl
            out = head + line + (nl + strip.replace("\n", nl) if strip else "") + nl + "".join(lines[i + 1:])
            break
    if out is None:
        out = (before + "\n" if before else "") + (strip + "\n" if strip else "") + text
    if end:
        out = out.rstrip("\r\n") + nl + nl + end.replace("\n", nl)
    return out


def last_updated(src, pages):
    """{page: 'YYYY-MM-DD'} from one git log pass; {} when there is no usable history."""
    try:
        log = subprocess.run(["git", "-C", src, "log", "--format=@%cs", "--name-only", "-M"],
                             capture_output=True, text=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError):
        return {}
    wanted, dates, day = set(pages), {}, None
    for line in log.splitlines():
        if line.startswith("@"):
            day = line[1:]
        elif line in wanted and line not in dates:
            dates[line] = day  # newest commit comes first
    return dates


def recent_pages(src, pages, count=RECENT_COUNT):
    """[(date, page)] newest first: pages added (not renamed) in git history, one per folder,
    so a new series takes one line and not the whole list."""
    try:
        log = subprocess.run(["git", "-C", src, "log", "--diff-filter=A", "-M", "--format=@%cs",
                              "--name-only", "--", "*.md"],
                             capture_output=True, text=True, check=True).stdout
    except (OSError, subprocess.CalledProcessError):
        return []
    wanted = {p for p in pages if p not in NOT_RECENT and not p.endswith("/README.md")
              and not p.startswith(SPLIT_FOLDERS)}
    found, folders, day = [], set(), None
    for line in log.splitlines():
        if line.startswith("@"):
            day = line[1:]
        elif line in wanted and os.path.dirname(line) not in folders:
            folders.add(os.path.dirname(line))
            found.append((day, line))
    return found[:count]


def page_title(out, page):
    with open(os.path.join(out, page), encoding="utf-8") as f:
        for line in f:
            if line.startswith("# "):
                return line[2:].strip().rsplit(" - ", 1)[-1].strip()
    return os.path.basename(page)[:-3]


def render_recent(out, recent):
    lines = ["<!-- recent:start -->", "", "## \U0001F195 Recently added", ""]
    lines += [f"- {day} \u00b7 [{page_title(out, page)}](/{page})" for day, page in recent]
    return "\n".join(lines + ["", "<!-- recent:end -->"])


HOME_LOGO_RE = re.compile(r"^!\[([^\]\n]*)\]\(https://github\.com/AhmedYousriSobhi/aCupOfTea/assets/[^)\s]+\)[ \t]*\r?\n", re.M)
HOME_ROW_RE = re.compile(r"^(\| \[[^\]]+\]\(/([^/)]+)/README\.md\)) \|", re.M)
HOME_TOP_RE = re.compile(r"\A# aCupOfTea[ \t]*\r?\n# ([^\r\n]+)\r?\n")
HOME_QUOTE_RE = re.compile(r"^> \*\*Knowledge, served in short sips\.\*\*[^\r\n]*\r?\n", re.M)


def render_home(text, pages, stories=None):
    """The deployed homepage, built from README.md (the source is unchanged): the bar comes first, with the logo and
    the tagline hanging from the ceiling as its sign and Ari's counter under it (.docs/ari-bar.js; the drawn bar and the
    sign are plain HTML, so they are there without JavaScript and after "Send Ari home"). Then the quote, a Search button
    and a link to the Map, a place for 'Continue reading' (filled in the browser), and page counts in the menu table.
    The H1 stays for search engines and screen readers; on screen the sign says the name.
    stories: page -> {hook, ...}, the openings Ari can use before anything is fetched."""
    logo = HOME_LOGO_RE.search(text)
    top = HOME_TOP_RE.match(text)
    if top and logo:
        text = text[:logo.start()] + text[logo.end():]
        tagline = re.sub(r"^([^:]+:) ", r"<b>\1</b> ", html.escape(top.group(1).strip()))
        sign = ('<div class="bar-front"><img class="bar-scene" src=".docs/icons/ari-bar.svg" alt="" width="900" height="250" '
                'loading="eager" data-no-zoom><div class="bar-sign">'
                f'<img class="bar-logo" src=".docs/icons/logo.png" alt="{html.escape(logo.group(1), quote=True)}" '
                'width="1061" height="365" loading="eager" data-no-zoom>'
                f'<p class="bar-tagline">{tagline}</p></div></div>\n'
                f'<div id="ari-bar"{story_hook.bar_attribute(stories)}></div>\n')  # filled by .docs/ari-bar.js
        text = "# aCupOfTea\n\n" + sign + text[top.end():]
    counts = {}
    for p in pages:
        top = p.split("/")[0]
        if "/" in p and not p.endswith("README.md"):
            counts[top] = counts.get(top, 0) + 1
    text = HOME_ROW_RE.sub(
        lambda m: f"{m.group(1)} <small>{counts[m.group(2)]} pages</small> |" if counts.get(m.group(2)) else m.group(0),
        text)
    extra = ('\n<div class="home-actions"><button type="button" class="home-search">'
             '\U0001F50D Search pages and code</button>'
             '<a class="home-map" href="#/.docs/generated/explore/map">\U0001F5FA\uFE0F Open the map of the site</a></div>\n'
             '<div class="home-continue" hidden></div>\n')
    return HOME_QUOTE_RE.sub(lambda m: m.group(0) + extra, text, count=1)


def site_version(src):
    """The git commit of the source (short), or a timestamp without git."""
    try:
        return subprocess.run(["git", "-C", src, "rev-parse", "--short=12", "HEAD"],
                              capture_output=True, text=True, check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return time.strftime("%Y%m%d%H%M%S", time.gmtime())


SCRIPT_TAG = r'[ \t]*<script src="\./\.docs/[\w-]+\.js"></script>\n'
BUNDLE_RUN = re.compile(r'(?:' + SCRIPT_TAG + r')(?:' + SCRIPT_TAG + r'|[ \t]*<!--[^>]*-->\n)+')


def bundle_scripts(out):
    """Join the run of local scripts that loads before Docsify into .docs/site.js (one request, not 13).

    Each file runs in its own try block, so one that throws cannot stop the rest, as with separate
    script tags. The scripts keep their order. Returns the number bundled (0 when the run is not found).
    """
    index = os.path.join(out, "index.html")
    with open(index, encoding="utf-8") as f:
        html = f.read()
    m = BUNDLE_RUN.search(html)
    if not m:
        return 0
    names = re.findall(r'<script src="\./\.docs/([\w-]+\.js)"', m.group(0))
    parts = []
    for name in names:
        with open(os.path.join(out, ".docs", name), encoding="utf-8") as f:
            parts.append("/* %s */\ntry {\n%s\n} catch (e) { console.error(%s, e); }\n" % (name, f.read(), json.dumps(name)))
    with open(os.path.join(out, ".docs", "site.js"), "w", encoding="utf-8") as f:
        f.write("".join(parts))
    html = html[:m.start()] + '  <script src="./.docs/site.js"></script>\n' + html[m.end():]
    with open(index, "w", encoding="utf-8") as f:
        f.write(html)
    return len(names)


def write_service_worker(src, out):
    """sw.js at the root of the staged site; (version, shell file count), or None without a template."""
    template = os.path.join(out, SW_TEMPLATE)
    index = os.path.join(out, "index.html")
    if not (os.path.exists(template) and os.path.exists(index)):
        return None
    with open(index, encoding="utf-8") as f:
        assets = [u[2:] if u.startswith("./") else u for u in ASSET_RE.findall(f.read())]
    shell = ["./", "index.html", ".docs/_sidebar.md", ".docs/_navbar.md", ".docs/_404.md", "README.md"]
    shell += [p for p in (".docs/index-titles.json", ".docs/last-updated.json", ".docs/generated/paths.json",
                          ".docs/ari-bar.js", ".docs/ari-bar.css", ".docs/icons/ari-bar.svg")
              if os.path.exists(os.path.join(out, p))]
    shell += [a for a in assets
              if a not in shell and (a.startswith("https://") or os.path.exists(os.path.join(out, a)))]
    version = site_version(src)
    with open(template, encoding="utf-8") as f:
        code = f.read()
    code = code.replace("'__SW_VERSION__'", json.dumps(version)).replace("['__SW_SHELL__']", json.dumps(shell))
    with open(os.path.join(out, "sw.js"), "w", encoding="utf-8") as f:
        f.write(code)
    return version, len(shell)


def stage(src, out, base_url=DEFAULT_BASE):
    src, out = os.path.abspath(src), os.path.abspath(out)
    if out == src or src.startswith(out + os.sep):
        sys.exit("--out must not be the source directory or one of its parents")
    if os.path.exists(out):
        if not os.path.exists(os.path.join(out, MARKER)):
            sys.exit(f"{out} exists and was not created by this script; refusing to delete it")
        shutil.rmtree(out)

    subs = set(submodule_paths(src))
    out_rel = os.path.relpath(out, src).replace(os.sep, "/")

    def ignore(dirpath, names):
        rel_dir = os.path.relpath(dirpath, src).replace(os.sep, "/")
        skip = set()
        for n in names:
            rel = n if rel_dir == "." else f"{rel_dir}/{n}"
            if n in (".git", ".claude", "__pycache__") or rel in subs or rel == out_rel or rel in LOCAL_ONLY:
                skip.add(n)
        return skip

    shutil.copytree(src, out, ignore=ignore)
    for s in sorted(subs):  # keep submodule folders as empty dirs, as in a CI checkout
        os.makedirs(os.path.join(out, s), exist_ok=True)

    related = {}
    rpath = os.path.join(src, ".docs/generated/related.json")
    if os.path.exists(rpath):
        with open(rpath, encoding="utf-8") as f:
            related = json.load(f)

    pages_all = list_pages(out, set(subs))
    dates = last_updated(src, pages_all)
    meta, summaries = {}, {}
    opath = os.path.join(src, ".docs/generated/objects.json")
    if os.path.exists(opath):
        with open(opath, encoding="utf-8") as f:
            objs = json.load(f)
        objs = objs.get("objects", list(objs.values())) if isinstance(objs, dict) else objs
        meta = {o["path"]: o for o in objs if isinstance(o, dict) and o.get("path")}
        summaries = {k: v["summary"] for k, v in meta.items() if v.get("summary")}

    stripped = appended = timed = 0
    originals = {}
    texts = {}
    for path in list_pages(out, set(subs)):
        with open(os.path.join(out, path), encoding="utf-8", newline="") as f:
            texts[path] = f.read()
    mentions = backlinks.build(texts)
    glossary_terms = glossary_links.parse(texts.get(glossary_links.GLOSSARY, ""))
    term_links = 0
    echo_marks = 0
    asks = {}  # page -> {term: reminder}, what Ari may ask about later (ari-bar.js, the second sip)
    stories = {}  # page -> {hook, tell, terms}, how Ari tells it (story_hook.py)
    in_palace = palace_routes(out)
    page_titles = {}
    for path, text in texts.items():
        h1 = re.search(r"^# +(.+?)\s*#*\s*$", text, re.M)
        page_titles[path] = (meta.get(path, {}).get("title") or (h1.group(1) if h1 else path)).strip()
    for path in list_pages(out, set(subs)):
        full = os.path.join(out, path)
        with open(full, encoding="utf-8", newline="") as f:
            text = f.read()
        originals[path] = text
        new = text
        split = split_front_matter(text)
        if split is not None:
            new = text[split[1]:]
            stripped += 1
        under_title = render_meta(path, new, meta.get(path, {}), dates.get(path))
        if under_title and split is not None:
            fm_labs = re.search(r"^labs:\s*\[(.*?)\]\s*$", text[:split[1]], re.M)
            under_title += render_lab_line(path, new, [x for x in re.split(r"[,\s]+", fm_labs.group(1)) if x] if fm_labs else [])
        if under_title and split is not None:
            under_title += keep_note.render(keep_note.from_front_matter(split[0]), RELATED_MARK)
        timed += bool(under_title)
        crumbs = render_breadcrumb(path, out, path[:-3] in in_palace) if under_title else ""
        at_end = ""
        if path in related:
            under_title += render_related(related[path])
            at_end = render_see_also(related[path], summaries)
            appended += 1
        at_end += backlinks.render(mentions.get(path), page_titles, summaries)
        body, n_terms = glossary_links.link_terms(path, drop_toc(path, new), glossary_terms)
        term_links += n_terms
        if split is not None:
            tale = story_hook.from_front_matter(split[0])
            if tale and meta.get(path, {}).get("status") != "draft":
                stories[path] = tale
            taught = echoes.from_front_matter(split[0])
            if taught:
                asks[path] = taught
            body, n_echo = echoes.apply(path, body, taught)
            echo_marks += n_echo
            crumbs = context_strip.render(context_strip.from_front_matter(split[0]), body) + crumbs
        new = put_related(body, under_title, crumbs, at_end)
        if new != text:
            with open(full, "w", encoding="utf-8", newline="") as f:
                f.write(new)

    n_code = write_code_pages(out, subs)
    n_share = write_share_pages(out, originals, base_url)

    recent = recent_pages(src, list_pages(out, set(subs)))
    n_sitemap, n_feed = feeds.write_all(out, base_url, [p for p in originals if p not in NOT_RECENT], dates,
                                        recent_pages(src, list_pages(out, set(subs)), count=30), originals)
    home = os.path.join(out, "README.md")
    if os.path.exists(home):
        with open(home, encoding="utf-8", newline="") as f:
            text = f.read()
        with open(home, "w", encoding="utf-8", newline="") as f:
            f.write(render_home(text, list_pages(out, set(subs)), stories))
    if recent and os.path.exists(home):
        with open(home, encoding="utf-8", newline="") as f:
            text = f.read()
        if RECENT_RE.search(text):
            with open(home, "w", encoding="utf-8", newline="") as f:
                f.write(RECENT_RE.sub(lambda m: render_recent(out, recent), text, count=1))

    if dates:
        with open(os.path.join(out, ".docs/last-updated.json"), "w", encoding="utf-8") as f:
            json.dump(dates, f, sort_keys=True, separators=(",", ":"))

    n_idx, titles_size, body_size = build_search_index(out, asks, stories)
    bundled = bundle_scripts(out)
    sw = write_service_worker(src, out)
    webp = convert_tree(out)
    images = optimize_tree(out)

    open(os.path.join(out, ".nojekyll"), "w").close()
    open(os.path.join(out, MARKER), "w").close()
    print(f"staged {out}: stripped front matter from {stripped} pages, "
          f"{echo_marks} memory echoes, reading time on {timed} pages, related strip on {appended} pages, "
          f"{term_links} glossary links, {n_code} code and notebook pages, {n_share} share pages, sitemap of {n_sitemap} pages and a feed of {n_feed},  {len(recent)} recent pages, "
          f"last-updated dates for {len(dates)} pages, "
          f"{bundled} scripts bundled into site.js, "
          f"search index of {n_idx} pages (titles {titles_size // 1024} KB, text {body_size // 1024} KB), "
          + (f"service worker {sw[0]} with {sw[1]} shell files" if sw else "no service worker")
          + f"; {webp}; {images}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--src", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
    ap.add_argument("--out", required=True)
    ap.add_argument("--base-url", default=DEFAULT_BASE,
                    help="public address of the site, used in share-page link previews")
    args = ap.parse_args()
    stage(args.src, args.out, args.base_url)


if __name__ == "__main__":
    main()
