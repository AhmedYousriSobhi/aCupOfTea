#!/usr/bin/env python3
"""Tests for stage_site.recent_pages: newest first, one page per folder, no split pages."""
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import stage_site as ss  # noqa: E402


class Recent(unittest.TestCase):
    def test_one_per_folder_and_no_split_pages(self):
        root = tempfile.mkdtemp()

        def git(*a):
            subprocess.run(["git", "-C", root, "-c", "user.name=t", "-c", "user.email=t@example.com", *a], check=True, capture_output=True)
        git("init", "-q")
        split = ss.SPLIT_FOLDERS[0] + "ssh.md"
        for page in ("tips/old.md", "a/one.md", "a/two.md", split, "a/README.md"):
            os.makedirs(os.path.dirname(os.path.join(root, page)), exist_ok=True)
            with open(os.path.join(root, page), "w") as f:
                f.write("# " + page + "\n")
            git("add", "-A")
            git("commit", "-qm", page)
        pages = ["tips/old.md", "a/one.md", "a/two.md", split, "a/README.md"]
        self.assertEqual([p for _, p in ss.recent_pages(root, pages)], ["a/two.md", "tips/old.md"])


if __name__ == "__main__":
    unittest.main()
