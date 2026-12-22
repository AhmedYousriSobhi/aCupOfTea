#!/usr/bin/env python3
"""Tests for journal.py: a new entry goes on top and nothing else changes."""
import datetime
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import journal  # noqa: E402

PAGE = "# Journal\n\n# Table of Notes\n- [Journal](#journal)\n- [17 Apr 2024 - Old](#17-apr-2024---old)\n\n# 17 Apr 2024 - Old\nold text\n"
DAY = datetime.date(2026, 12, 5)


class Journal(unittest.TestCase):
    def test_newest_first_and_old_text_kept(self):
        out = journal.add(PAGE, "What's new", "It broke.", DAY)
        self.assertLess(out.index("# 5 Dec 2026 - What's new\nIt broke."), out.index("# 17 Apr 2024 - Old"))
        self.assertIn("- [5 Dec 2026 - What's new](#5-dec-2026---whats-new)\n- [17 Apr 2024", out)
        kept = [x for x in out.split("\n") if x in PAGE.split("\n")]
        self.assertEqual([x for x in kept if x], [x for x in PAGE.split("\n") if x])

    def test_empty_journal(self):
        self.assertTrue(journal.add("# Journal\n\n", "First", "Text.", DAY).endswith("# 5 Dec 2026 - First\nText.\n\n"))

    def test_refuses_empty_and_double(self):
        with self.assertRaises(ValueError):
            journal.add(PAGE, "x", " ", DAY)
        with self.assertRaises(ValueError):
            journal.add(journal.add(PAGE, "x", "y", DAY), "x", "y", DAY)


if __name__ == "__main__":
    unittest.main()
