#!/usr/bin/env python3
"""Tests for story_hook.py: how Ari tells a page as a story."""
import html
import json
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import story_hook as sh  # noqa: E402

GOOD = {"hook": "the node that couldn't reach half the cluster", "tell": "The light was green. The cable was new.",
        "terms": ["VLAN", "IP address"]}


class Problems(unittest.TestCase):
    def bad(self, **change):
        return sh.problems({**GOOD, **change})

    def test_good(self):
        self.assertEqual(sh.problems(GOOD), [])
        self.assertEqual(sh.problems({k: GOOD[k] for k in ("hook", "tell")}), [])

    def test_shape(self):
        self.assertTrue(sh.problems("a story"))
        self.assertTrue(sh.problems({"hook": GOOD["hook"]}))
        self.assertTrue(self.bad(ending="x"))
        self.assertTrue(self.bad(terms="VLAN"))
        self.assertTrue(self.bad(terms=["a"] * 9))

    def test_hook_finishes_a_sentence(self):
        self.assertTrue(self.bad(hook="The node"))
        self.assertTrue(self.bad(hook="the node."))
        self.assertTrue(self.bad(hook="the " + "x" * 110))

    def test_plain_text_and_two_sentences(self):
        self.assertTrue(self.bad(tell="a <b>bold</b> one"))
        self.assertTrue(self.bad(hook="the {h} node"))
        self.assertTrue(self.bad(tell="One. Two. Three."))
        self.assertEqual(self.bad(tell="From 4.9 to 6.0 seconds. Really?"), [])


class Terms(unittest.TestCase):
    def test_a_term_must_be_on_the_page(self):
        self.assertEqual(sh.unused_terms(GOOD, "Two VLANs and one IP address."), [])
        self.assertEqual(sh.unused_terms(GOOD, "Two vlanish things"), ["VLAN", "IP address"])


class Reading(unittest.TestCase):
    def test_from_front_matter(self):
        self.assertEqual(sh.from_front_matter('title: T\nstory:\n  hook: "the node"\n  tell: "It hung."\n'),
                         {"hook": "the node", "tell": "It hung.", "terms": []})
        self.assertIsNone(sh.from_front_matter("title: T\n"))
        self.assertIsNone(sh.from_front_matter("story: [broken\n"))
        self.assertIsNone(sh.from_front_matter("story:\n  hook: 'The Node.'\n  tell: x\n"))

    def test_attribute_survives_quotes(self):
        attr = sh.bar_attribute({"a/b.md": {"hook": 'the word that means "wait" & \'go\''}})
        raw = re.fullmatch(r' data-stories="([^"]*)"', attr).group(1)
        self.assertEqual(json.loads(html.unescape(raw)), [["/a/b", 'the word that means "wait" & \'go\'']])
        self.assertEqual(sh.bar_attribute({}), "")


if __name__ == "__main__":
    unittest.main()
