#!/usr/bin/env python3
"""Tests for context_strip.py."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import context_strip as cs  # noqa: E402

BODY = "# T\n\n## One Monday, on Dana's cluster\n\ntext\n\n```\n## not a heading\n```\n\n### Same\n\n### Same\n"


class Ids(unittest.TestCase):
    def test_docsify_ids_skip_fences_and_number_repeats(self):
        self.assertEqual(cs.heading_ids(BODY), ["one-monday-on-danas-cluster", "same", "same-1"])

    def test_unknown_ids(self):
        self.assertEqual(cs.unknown_ids({"same": "x", "nope": "y"}, BODY), ["nope"])


class Problems(unittest.TestCase):
    def test_good(self):
        self.assertEqual(cs.problems({"same": "6 nodes · Backfill ON"}), [])

    def test_not_a_mapping_too_long_too_many_markup(self):
        self.assertTrue(cs.problems(["a"]))
        self.assertTrue(cs.problems({"a": "x" * 121}))
        self.assertTrue(cs.problems({"s%d" % i: "x" for i in range(7)}))
        self.assertTrue(cs.problems({"a": "<b>x</b>"}))
        self.assertTrue(cs.problems({"a": "two\nlines"}))


class Render(unittest.TestCase):
    def test_escapes_attributes(self):
        out = cs.render({"same": 'a "q" & b'}, BODY)
        self.assertIn('data-section="same"', out)
        self.assertIn('data-text="a &quot;q&quot; &amp; b"', out)
        self.assertNotIn("<script", out)

    def test_nothing_for_missing_invalid_or_unknown(self):
        self.assertEqual(cs.render(None, BODY), "")
        self.assertEqual(cs.render({"same": "<x>"}, BODY), "")
        self.assertEqual(cs.render({"nope": "x"}, BODY), "")

    def test_front_matter(self):
        self.assertEqual(cs.from_front_matter("context:\n  a: b\n"), {"a": "b"})
        self.assertIsNone(cs.from_front_matter("title: x\n"))


if __name__ == "__main__":
    unittest.main()
