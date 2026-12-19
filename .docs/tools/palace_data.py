#!/usr/bin/env python3
"""Data for the palace on Explore > Map (.docs/palace.js draws it).

Every area of the site (site_map.area_of) is a room, every folder under it a
shelf, every page a book. The rooms are laid out once, here, as a floor plan:
the fields/ areas in one wing, the top-level sections in the other, each room
sized by its pages (at least MIN_WEIGHT, so a one-page room still has a name).
The order of the rooms is searched so that rooms whose pages link sit side by
side, where a shared wall can carry the link as a door.

The plan must not move between builds for no reason: the search starts from
the order already committed in palace.json and only swaps two rooms when that
puts more linked rooms side by side (a local search to its end, so a second
run changes nothing). Without a committed order it starts from a few seeded
shuffles (our own generator, not `random`, so every Python gives the same
plan). Room links are the page pairs site_map.area_links counts, so a door
shows the same number as the Areas table under the map.

Each room keeps its colour (a hue, 0-359) for good: a hue once written to
palace.json is read back and kept, whatever happens to page counts. The first
build gives the rooms golden-angle hues in order; a new room later takes the
hue farthest from all the others.
"""
import math
import re
import os

from backlinks import build as build_backlinks
from site_map import area_of

MIN_WEIGHT = 3          # a room is drawn as if it had at least this many pages
GAP = 28                # space between the two wings
TOL = 30                # rooms closer than this share a wall
MIN_SHARED = 40         # a wall shorter than this is too short for a door
PLANS = {"wide": (1000, 640), "tall": (640, 1000)}
RESTARTS = 12


def page_pairs(texts, objects):
    """{(page_a, page_b): kind} for every linked page pair. kind: 2 = a is b's prerequisite
    (the pair is kept in that order), 1 = related, 0 = a link in the text (both a < b)."""
    pairs = {}

    def add(a, b, kind):
        if a == b:
            return
        key = tuple(sorted((a, b)))
        old = pairs.get(key) or pairs.get(key[::-1])
        if old is not None and old >= kind:
            return
        pairs.pop(key, None)
        pairs.pop(key[::-1], None)
        pairs[(a, b) if kind == 2 else key] = kind
    for dest, sources in build_backlinks(texts).items():
        for src in sources:
            add(src, dest, 0)
    by_id = {oid: o["path"] for oid, o in objects.items()}
    for o in objects.values():
        for target in o["relations"]["related"]:
            if target in by_id:
                add(o["path"], by_id[target], 1)
        for target in o["relations"]["prerequisites"]:
            if target in by_id:
                add(by_id[target], o["path"], 2)
    return pairs


class Lcg:
    """A small seeded generator (the same numbers on every Python)."""

    def __init__(self, seed):
        self.s = seed

    def below(self, n):
        self.s = (self.s * 6364136223846793005 + 1442695040888963407) % 2 ** 64
        return (self.s >> 33) % n

    def shuffle(self, items):
        for i in range(len(items) - 1, 0, -1):
            j = self.below(i + 1)
            items[i], items[j] = items[j], items[i]


def split(items, weight, x, y, w, h, out):
    """Ordered binary split: halves by weight, along the longer side."""
    if len(items) == 1:
        out[items[0]] = (x, y, w, h)
        return
    total = sum(weight[i] for i in items)
    acc, best = 0, (math.inf, 1)
    for k in range(1, len(items)):
        acc += weight[items[k - 1]]
        best = min(best, (abs(acc - total / 2), k))
    k = best[1]
    f = sum(weight[i] for i in items[:k]) / total
    if w >= h:
        split(items[:k], weight, x, y, w * f, h, out)
        split(items[k:], weight, x + w * f, y, w * (1 - f), h, out)
    else:
        split(items[:k], weight, x, y, w, h * f, out)
        split(items[k:], weight, x, y + h * f, w, h * (1 - f), out)


def plan(order, weight, wing, size, wide):
    """{room: (x, y, w, h)}: the fields/ wing first, then the top-level wing."""
    W, H = size
    a = [i for i in order if wing[i] == 0]
    b = [i for i in order if wing[i] == 1]
    ta, tb = sum(weight[i] for i in a), sum(weight[i] for i in b)
    out = {}
    if not b or not a:
        split(a or b, weight, 0, 0, W, H, out)
    elif wide:
        w0 = (W - GAP) * ta / (ta + tb)
        split(a, weight, 0, 0, w0, H, out)
        split(b, weight, w0 + GAP, 0, W - w0 - GAP, H, out)
    else:
        h0 = (H - GAP) * ta / (ta + tb)
        split(a, weight, 0, 0, W, h0, out)
        split(b, weight, 0, h0 + GAP, W, H - h0 - GAP, out)
    return out


def shared_wall(r, s):
    """Length of the wall two rooms share (0 when they don't)."""
    (x1, y1, w1, h1), (x2, y2, w2, h2) = r, s
    if min(abs(x1 + w1 - x2), abs(x2 + w2 - x1)) <= TOL:
        ov = min(y1 + h1, y2 + h2) - max(y1, y2)
        if ov > MIN_SHARED:
            return ov
    if min(abs(y1 + h1 - y2), abs(y2 + h2 - y1)) <= TOL:
        ov = min(x1 + w1, x2 + w2) - max(x1, x2)
        if ov > MIN_SHARED:
            return ov
    return 0


def score(rooms, links):
    """Linked neighbours score (more for more links); thin or tiny rooms cost."""
    sc = 0
    for (a, b), c in links.items():
        if shared_wall(rooms[a], rooms[b]):
            sc += 10 + 3 * c
    for x, y, w, h in rooms.values():
        sc -= max(0, max(w / h, h / w) - 2.2) * 12
        sc -= max(0, 70 - min(w, h))
    return sc


def improve(order, value):
    """Swap two rooms while that raises the score; stops at a local best (a rerun changes nothing)."""
    best = value(order)
    changed = True
    while changed:
        changed = False
        for i in range(len(order)):
            for j in range(i + 1, len(order)):
                cand = order[:]
                cand[i], cand[j] = cand[j], cand[i]
                v = value(cand)
                if v > best + 1e-9:
                    order, best, changed = cand, v, True
    return order, best


def search(n, previous, value):
    if previous is not None:
        return improve(previous, value)[0]
    rng, best = Lcg(7), None
    for _ in range(RESTARTS):
        order = list(range(n))
        rng.shuffle(order)
        order, v = improve(order, value)
        if best is None or v > best[0] + 1e-9:
            best = (v, order)
    return best[1]


GOLDEN = 137.508


def hues(keys, previous):
    """{area: hue}: kept from the committed data, a new area gets the hue farthest from the rest."""
    kept = {a["key"]: a["hue"] for a in (previous or {}).get("areas", []) if isinstance(a.get("hue"), int)}
    if not kept:
        return {a: round((i * GOLDEN) % 360) % 360 for i, a in enumerate(keys)}
    out = {a: kept[a] for a in keys if a in kept}
    for a in keys:
        if a not in out:
            used = list(out.values()) or [0]
            out[a] = max(range(360), key=lambda h: (min(min(abs(h - u), 360 - abs(h - u)) for u in used), -h))
    return out


PICTURE_RE = re.compile(r"!\[([^\]]*)\]\(([^)\s]+)")
FENCE_RE = re.compile(r"^(```|~~~).*?^\1", re.S | re.M)
PICTURE_EXT = (".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif")


def picture(path, text, exists):
    """The repo path of the page's first picture of its own, or None (on a card it sits beside
    the title, so it is decorative and carries no description).
    A page-relative src is joined with the page's folder, a root-absolute one used as is;
    remote pictures, pictures in code fences and site icons (.docs/) are skipped."""
    for _alt, src in PICTURE_RE.findall(FENCE_RE.sub("", text)):
        if "://" in src or src.startswith("data:") or not src.lower().endswith(PICTURE_EXT):
            continue
        rel = src.lstrip("/") if src.startswith("/") else os.path.normpath(os.path.join(os.path.dirname(path), src))
        if rel.startswith((".docs/", "..")) or not exists(rel):
            continue
        return rel.replace(os.sep, "/")
    return None


def build(texts, objects, title_of, page_title, learning_paths, previous=None, exists=None):
    """The palace data. texts: {path: text} of every page; title_of(area) -> its name;
    page_title(path) -> a page's title; learning_paths: [[page path, ...], ...] in reading order;
    previous: the palace.json committed before (its room order is kept where it still works);
    exists(repo path) -> bool: given, each page carries its first picture (a 5th field, its path)."""
    pages = sorted(p for p in texts if area_of(p) and os.path.basename(p) != "README.md")
    counts = {}
    for p in pages:
        counts[area_of(p)] = counts.get(area_of(p), 0) + 1
    keys = sorted(counts, key=lambda a: (-counts[a], a))
    ix = {a: i for i, a in enumerate(keys)}
    wing = [0 if a.startswith("fields/") else 1 for a in keys]
    weight = [max(counts[a], MIN_WEIGHT) for a in keys]

    pairs = page_pairs(texts, objects)
    links, kinds = {}, {}
    for (a, b), kind in sorted(pairs.items()):
        x, y = area_of(a), area_of(b)
        if x in ix and y in ix and x != y:
            key = tuple(sorted((ix[x], ix[y])))
            links[key] = links.get(key, 0) + 1
            kinds.setdefault(key, [0, 0, 0])[kind] += 1

    floor, orders = {}, {}
    for name, size in PLANS.items():
        prev = None
        if previous and name in previous.get("order", {}):
            known = [ix[k] for k in previous["order"][name] if k in ix]
            prev = known + [i for i in range(len(keys)) if i not in known]
        wide = name == "wide"
        order = search(len(keys), prev, lambda o: score(plan(o, weight, wing, size, wide), links))
        rooms = plan(order, weight, wing, size, wide)
        floor[name] = [[round(v, 1) for v in rooms[i]] for i in range(len(keys))]
        orders[name] = [keys[i] for i in order]

    def shelf(p):
        rest = p[len(area_of(p)) + 1:].split("/")
        return rest[0] if len(rest) > 1 else ""
    by_path = {o["path"]: o for o in objects.values()}
    pages.sort(key=lambda p: (ix[area_of(p)], shelf(p), by_path.get(p, {}).get("order") or math.inf,
                              page_title(p).lower(), p))
    pix = {p: i for i, p in enumerate(pages)}
    edges = []
    for (a, b), kind in sorted(pairs.items()):
        if a in pix and b in pix:   # a prerequisite edge runs [read first, then]
            edges.append([pix[a], pix[b], kind])
    paths = [[pix[p] for p in chain if p in pix] for chain in learning_paths]
    hue = hues(keys, previous)
    shelves = {a: {} for a in keys}
    for p in pages:   # each folder under a room is a branch of its mind map, named like its sidebar group
        k = shelf(p)
        if k and k not in shelves[area_of(p)]:
            shelves[area_of(p)][k] = title_of(f"{area_of(p)}/{k}") or k.replace("-", " ")
    return {
        "areas": [{"key": a, "name": title_of(a) or a.rsplit("/", 1)[-1], "pages": counts[a], "wing": wing[ix[a]],
                   "hue": hue[a], "shelves": shelves[a]} for a in keys],
        "floor": floor,
        "order": orders,
        "links": [[a, b, c, kinds[(a, b)]] for (a, b), c in sorted(links.items())],
        "pages": [[page_title(p), ix[area_of(p)], shelf(p), p[:-3]]
                  + ([pic] if exists and (pic := picture(p, texts[p], exists)) else []) for p in pages],
        "edges": edges,
        "paths": [c for c in paths if len(c) > 1],
    }
