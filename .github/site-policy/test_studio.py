"""Çevrimdışı kabul denetimi için bağımsız, sentetik sayfalar."""

from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main

from studio import HOME, PAGES, check


def fixture(name):
    connection = " https://formsubmit.co" if name in HOME else ""
    route = "" if name == "index.html" else name
    form = """
    <form id="brief-form" method="dialog">
      <input id="reply" name="email" type="email" required maxlength="254">
      <textarea id="idea" name="message" required maxlength="1200"></textarea>
      <input name="_honey" hidden>
    </form>""" if name in HOME else ""
    return f"""<!doctype html><html><head>
    <meta name="referrer" content="no-referrer">
    <meta http-equiv="Content-Security-Policy"
          content="default-src 'self'; script-src 'self'; style-src 'self';
          connect-src 'self'{connection}; object-src 'none'; frame-src 'none';
          base-uri 'none'; form-action 'none'">
    <link rel="canonical" href="https://erashustudio.com/{route}">
    <link rel="stylesheet" href="/style.css?v=1">
    <script src="./demo.js"></script><script type="application/ld+json">{{}}</script>
    </head><body><a target="_blank" href="/" rel="noreferrer noopener">Demo</a>
    {form}</body></html>"""


class StudioTests(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for name in PAGES:
            (self.root / name).parent.mkdir(parents=True, exist_ok=True)
            (self.root / name).write_text(fixture(name), encoding="utf-8")
        (self.root / "CNAME").write_text("erashustudio.com\n", encoding="utf-8")

    def rewrite(self, name, old, new):
        page = fixture(name)
        self.assertIn(old, page)
        (self.root / name).write_text(page.replace(old, new), encoding="utf-8")

    def codes(self):
        return {f["id"] for f in check(self.root)[0]}

    def test_approved(self):
        findings, stats = check(self.root)
        self.assertEqual(findings, [])
        self.assertEqual(stats, dict(pages=17, csp=17, referrer=17, canonical=17,
                                     stylesheets=17, scripts=17, blank_links=17,
                                     forms=2, inline_style_pages=0))

    def test_one_warning(self):
        for name in PAGES:
            self.rewrite(name, "style-src 'self'", "style-src 'self' 'unsafe-inline'")
        findings, stats = check(self.root)
        self.assertEqual(stats["inline_style_pages"], 17)
        self.assertEqual([(f["id"], f["level"]) for f in findings], [("STUDIO_INLINE_STYLE", "warn")])

    def test_domain_and_inventory(self):
        (self.root / "CNAME").write_text("example.invalid", encoding="utf-8")
        (self.root / "nested").mkdir()
        (self.root / "privacy.html").rename(self.root / "nested" / "privacy.html")
        self.assertEqual(self.codes(), {"STUDIO_FILE", "STUDIO_EXTRA", "STUDIO_DOMAIN"})

    def test_scoped_permissions_and_order(self):
        edits = [
            ("privacy.html", "connect-src 'self'", "connect-src 'self' https://formsubmit.co"),
            ("en.html", " https://formsubmit.co", ""),
            ("index.html", "script-src 'self'", "script-src 'self' 'unsafe-inline'"),
            ("index.html", "base-uri 'none'", "base-uri 'self'"),
            ("index.html", "object-src 'none'", "object-src 'none'; object-src 'none'"),
            ("index.html", "<meta http-equiv", '<script src="early.js"></script><meta http-equiv'),
        ]
        for name, old, new in edits:
            with self.subTest(name=name, edit=old):
                self.rewrite(name, old, new)
                self.assertEqual(self.codes(), {"STUDIO_CSP"})
                (self.root / name).write_text(fixture(name), encoding="utf-8")

    def test_local_references_and_privacy(self):
        self.rewrite("en.html", "./demo.js", "//example.invalid/demo.js")
        self.rewrite("index.html", "/style.css", "https://example.invalid/style.css")
        self.rewrite("qr-menu.html", "no-referrer", "origin")
        self.rewrite("gizlilik.html", "https://", "http://")
        self.rewrite("privacy.html", "noreferrer noopener", "noreferrer")
        self.assertEqual(self.codes(), {"STUDIO_SCRIPT", "STUDIO_CSS", "STUDIO_LINK",
                                        "STUDIO_CANONICAL", "STUDIO_REFERRER"})

    def test_form(self):
        for old, new in (("254", "255"), ("1200", "3000"), ("required", ""),
                         ("_honey", "other"), ("dialog", "get"), ("<form ", "<form novalidate ")):
            with self.subTest(edit=old):
                self.rewrite("en.html", old, new)
                self.assertEqual(self.codes(), {"STUDIO_FORM"})


if __name__ == "__main__":
    main()
