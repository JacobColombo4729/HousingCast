"""Reviews W1 and W3: no page or document calls a project's margin "room", or cites the two weak sources.

Housing readers may take "room" for a bedroom, so the site and the written deliverables say "margin per unit"
(what a project leaves after land, construction and soft costs). Code names such as adu_room are not shown to
readers and stay. The check refuses reader-facing phrases built on "room" in the site's scripts, and the word
itself in the documents rendered from docs/templates/.
"""
import os
import re
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(ROOT, "design", "mockups", "v5", "js")
DOCS = [os.path.join(ROOT, "docs", "templates", n) for n in os.listdir(os.path.join(ROOT, "docs", "templates"))]
DOCS += [os.path.join(ROOT, "docs", os.path.basename(p)) for p in DOCS]

# Phrases a reader would see; code such as "const room =" or "e.room" does not match.
READER_ROOM = re.compile(r"(?i)\broom per unit\b|\bof room\b|\b(leaves|no|the|its|this)\s+room\b|'s room\b|room<sub>|\"Room\"|\bRoom per\b")


class RoomWordingTests(unittest.TestCase):
    """"Margin per unit", never "room"."""

    def test_site_says_margin(self):
        """No script shows a reader a phrase built on "room"."""
        for name in sorted(os.listdir(JS)):
            if not name.endswith(".js"):
                continue
            with open(os.path.join(JS, name), encoding="utf-8") as f:
                for number, line in enumerate(f, 1):
                    m = READER_ROOM.search(line)
                    self.assertIsNone(m, f"{name}:{number} says \"{m.group(0) if m else ''}\"; say \"margin\" instead")

    def test_documents_say_margin(self):
        """No template or rendered document uses the word "room"."""
        for path in DOCS:
            with open(path, encoding="utf-8") as f:
                text = f.read()
            self.assertIsNone(re.search(r"(?i)\broom\b", text), os.path.relpath(path, ROOT))


class CitationTests(unittest.TestCase):
    """Review W3: the two weak citations are gone (D-168)."""

    def test_weak_citations_are_gone(self):
        """No reference, page or document cites Permavia or the do-not-cite draft of Gabriel and Kung."""
        paths = [os.path.join(ROOT, "docs", "references", "references.yaml"), os.path.join(ROOT, "docs", "references", "REFERENCES.md"),
                 os.path.join(ROOT, "design", "mockups", "v5", "data", "site.js")] + DOCS
        paths += [os.path.join(JS, n) for n in os.listdir(JS) if n.endswith(".js")]
        for path in paths:
            with open(path, encoding="utf-8") as f:
                text = f.read()
            for phrase in ("Permavia", "marked do not cite", "Gabriel and Kung 2023", "Kung (2023)"):
                self.assertFalse(phrase in text, f"{os.path.relpath(path, ROOT)} contains \"{phrase}\"")


if __name__ == "__main__":
    unittest.main()
