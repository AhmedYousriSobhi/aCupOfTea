#!/usr/bin/env python3
"""Tests for echoes.py."""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import echoes as ec  # noqa: E402

SAY = {"backfill": "a small job slips into an idle gap"}


class Apply(unittest.TestCase):
    def test_bold_definition_is_left_alone_earlier_and_later_uses_are_marked(self):
        text = "A forward mention of backfill.\n\nThe **backfill** idea.\n\nLater, backfill again.\n"
        out, n = ec.apply("p.md", text, SAY)
        self.assertEqual(n, 2)
        self.assertIn(">backfill</span>.", out.split("\n\n")[0])
        self.assertEqual(out.split("\n\n")[1], "The **backfill** idea.")

    def test_without_bold_the_first_use_is_the_definition(self):
        text = "Backfill is explained here.\n\nLater, backfill again.\n"
        out, n = ec.apply("p.md", text, SAY)
        self.assertEqual(n, 1)
        self.assertIn('<span class="echo" tabindex="0" data-echo="a small job slips into an idle gap">backfill</span> again', out)
        self.assertTrue(out.startswith("Backfill is explained here."))

    def test_never_in_code_links_headings_tables_or_html(self):
        text = ("The backfill idea.\n\n# About backfill\n\n`backfill` and [backfill](/x.md) and <b class='backfill'>x</b>.\n\n"
                "| backfill |\n| --- |\n\n```\nbackfill\n```\n")
        out, n = ec.apply("p.md", text, SAY)
        self.assertEqual(n, 0)
        self.assertEqual(out, text)

    def test_plural_case_and_cap(self):
        text = "backfill first.\n" + "\n".join("Backfills number %d." % i for i in range(9))
        out, n = ec.apply("p.md", text, SAY)
        self.assertEqual(n, ec.MAX_PER_TERM)
        self.assertIn(">Backfills</span> number 0", out)

    def test_one_per_line_and_attribute_is_escaped(self):
        text = "backfill one.\nbackfill and backfill.\n"
        out, n = ec.apply("p.md", text, {"backfill": 'say "hi" & more'})
        self.assertEqual(n, 1)
        self.assertIn('data-echo="say &quot;hi&quot; &amp; more"', out)

    def test_not_inside_longer_words_or_paths(self):
        out, n = ec.apply("p.md", "backfill here.\nbackfilling and /a/backfill.md and a-backfill\n", SAY)
        self.assertEqual(n, 0)

    def test_folder_index_and_bad_values_are_left_alone(self):
        text = "## Contents\n\nbackfill backfill\n"
        self.assertEqual(ec.apply("README.md", text, SAY), (text, 0))
        self.assertEqual(ec.apply("p.md", "backfill backfill\n", {"backfill": "<script>"}), ("backfill backfill\n", 0))


class Problems(unittest.TestCase):
    def test_good_and_bad(self):
        self.assertEqual(ec.problems(SAY), [])
        self.assertTrue(ec.problems({}))
        self.assertTrue(ec.problems({"a": "x" * 200}))
        self.assertTrue(ec.problems({"a": "has `code`"}))
        self.assertTrue(ec.problems({str(i): "x" for i in range(9)}))

    def test_count_uses(self):
        self.assertEqual(ec.count_uses("backfill one\n`backfill`\nbackfills two\n", "backfill"), 2)


if __name__ == "__main__":
    unittest.main()
