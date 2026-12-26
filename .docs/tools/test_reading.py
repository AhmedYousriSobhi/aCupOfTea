#!/usr/bin/env python3
"""Tests for reading time: picture descriptions are not read, link text is.

Usage: python3 .docs/tools/test_reading.py
"""
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import generate_index  # noqa: E402
import page_scaffold  # noqa: E402
from reading import body_words, reading_minutes  # noqa: E402

LONG_ALT = " ".join(["word"] * 300)


class ReadingTime(unittest.TestCase):
    def test_plain_words_count(self):
        self.assertEqual(body_words("one two three"), 3)

    def test_inline_image_alt_is_not_counted(self):
        self.assertEqual(body_words(f"before ![{LONG_ALT}](images/x.svg) after"), 2)

    def test_image_with_docsify_size_and_title(self):
        self.assertEqual(body_words("a ![a long alt](images/x.png ':size=640x480') b"), 2)
        self.assertEqual(body_words('a ![a long alt](images/x.png "a title") b'), 2)

    def test_reference_image_and_html_img(self):
        self.assertEqual(body_words("a ![many alt words][fig1] b"), 2)
        self.assertEqual(body_words('a <img src="x.png" alt="many alt words here"> b'), 2)

    def test_link_text_still_counts(self):
        self.assertEqual(body_words("see [the OOM killer page](/x.md) now"), 6)

    def test_fenced_code_is_not_counted(self):
        self.assertEqual(body_words("a\n\n```bash\necho one two three\n```\n\nb"), 2)

    def test_long_alt_text_does_not_add_minutes(self):
        body = " ".join(["w"] * 190) + f"\n\n![{LONG_ALT}](images/x.svg)\n"
        self.assertEqual(reading_minutes(body), 1)

    def test_site_and_check_agree(self):
        body = " ".join(["w"] * 450) + f"\n\n![{LONG_ALT}](images/x.svg)\n\n```text\n{LONG_ALT}\n```\n"
        self.assertEqual(generate_index.reading_time_min(body), 3)
        self.assertEqual(page_scaffold.reading_time(body), 3)


if __name__ == "__main__":
    unittest.main()
