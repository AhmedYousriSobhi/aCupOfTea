#!/usr/bin/env python3
"""Tests for keep_note.py and its place under the page title."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import keep_note as kn  # noqa: E402
import stage_site as ss  # noqa: E402


class Problems(unittest.TestCase):
    def test_one_alone_is_valid(self):
        self.assertEqual(kn.problems({"keep": "the order of steps"}), [])
        self.assertEqual(kn.problems({"forget": "the flags"}), [])

    def test_bad_values(self):
        self.assertTrue(kn.problems({"keep": ""}))
        self.assertTrue(kn.problems({"keep": ["a"]}))
        self.assertTrue(kn.problems({"keep": "a\nb"}))
        self.assertTrue(kn.problems({"forget": "x" * 141}))
        self.assertTrue(kn.problems({"forget": "use <b>this</b>"}))
        self.assertTrue(kn.problems({"keep": "a `cmd`"}))


class Render(unittest.TestCase):
    def test_both_lines_escaped(self):
        out = kn.render({"keep": "a & b", "forget": "c"})
        self.assertIn("Hold onto</span> a &amp; b", out)
        self.assertIn("Fine to forget</span> c", out)

    def test_one_line_and_none(self):
        self.assertNotIn("Fine to forget", kn.render({"keep": "a"}))
        self.assertEqual(kn.render({}), "")

    def test_from_front_matter(self):
        self.assertEqual(kn.from_front_matter("title: T\nkeep: 'one'\nforget: two\n"), {"keep": "one", "forget": "two"})
        self.assertEqual(kn.from_front_matter("title: T\n"), {})
        self.assertEqual(kn.from_front_matter("keep: 'a <b>'\n"), {})


class Placement(unittest.TestCase):
    def test_note_sits_between_meta_and_related_strip(self):
        under = ss.render_meta("a/p.md", "# T\n\nwords\n", {}, None) + kn.render({"keep": "k"}, ss.RELATED_MARK) \
            + ss.render_related({"prerequisites": [{"title": "P", "path": "p.md"}]})
        self.assertLess(under.index("reading-time"), under.index("keep-note"))
        self.assertLess(under.index("keep-note"), under.index("related-strip"))


if __name__ == "__main__":
    unittest.main()
