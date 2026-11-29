"""The committed frontend build (src/wormhole/frontend/) matches its sources (ui/)."""

import hashlib
import json
import unittest
from pathlib import Path

from wormhole import web
from wormhole.config import ROOT

UI = ROOT / "ui"
# Same list and hashing as ui/fingerprint.ts.
SOURCES = ["index.html", "package.json", "package-lock.json", "tsconfig.json",
           "vite.config.ts", "fingerprint.ts", "src", "public"]


def files(entry: Path) -> list:
    if not entry.is_dir():
        return [entry]
    return [f for child in sorted(entry.iterdir()) if not child.name.startswith(".")
            for f in files(child)]


def fingerprint(root: Path) -> str:
    """sha256 over "relative/path\\0<bytes>\\0" for every source file, sorted by path."""
    paths = sorted(p.relative_to(root).as_posix()
                   for entry in SOURCES for p in files(root / entry))
    h = hashlib.sha256()
    for rel in paths:
        h.update(rel.encode() + b"\0")
        h.update((root / rel).read_bytes())
        h.update(b"\0")
    return h.hexdigest()


class BuildTest(unittest.TestCase):
    def test_build_is_up_to_date(self):
        stamp = json.loads((web.FRONTEND / "build.json").read_text())
        self.assertEqual(stamp["source"], fingerprint(UI),
                         "ui/ changed since the last build: run `make ui` and commit "
                         "src/wormhole/frontend/")

    def test_build_has_page_and_assets(self):
        page = (web.FRONTEND / "index.html").read_text()
        self.assertIn('src="/assets/app.js"', page)
        self.assertIn('href="/assets/app.css"', page)
        for name in ("assets/app.js", "assets/app.css", "manifest.webmanifest",
                     "icons/now-playing.jpg", "icons/renderer-48.png"):
            self.assertTrue((web.FRONTEND / name).is_file(), name)


if __name__ == "__main__":
    unittest.main()
