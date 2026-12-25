"""Yalnızca bellekteki sentetik başlık örnekleri."""
import unittest
from headers import evaluate


GOOD = {
    "Content-Type": "text/html; charset=utf-8",
    "X-Content-Type-Options": "NoSniff",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'",
    "Permissions-Policy": "camera=(), microphone=()",
}


class HeaderTests(unittest.TestCase):
    def test_reference_policies(self):
        for site in ("studio",):
            self.assertEqual(evaluate(site, GOOD), [])
            alternative = {
                **GOOD, "Referrer-Policy": "unsafe-url, no-referrer",
                "Content-Security-Policy": "script-src 'self'; img-src *",
                "X-Frame-Options": "SAMEORIGIN",
                "Strict-Transport-Security": 'Max-Age = "31536000"',
                "Permissions-Policy": "geolocation=*, camera = ( ), microphone=()",
            }
            self.assertEqual(evaluate(site, alternative), [])

    def test_missing_headers_are_recommendations(self):
        issues = evaluate("studio", {})
        self.assertEqual(len(issues), 8)
        for issue in issues:
            self.assertEqual(set(issue), {"id", "file", "detail", "level"})
            self.assertEqual(issue["file"], "studio/headers")
            self.assertEqual(issue["level"], "warn")

    def test_report_only_is_not_enforcement(self):
        record = GOOD.copy()
        record["Content-Security-Policy-Report-Only"] = record.pop("Content-Security-Policy")
        self.assertEqual([r["id"] for r in evaluate("studio", record)], ["HTTP_CSP", "HTTP_FRAME"])
        record["X-Frame-Options"] = "DENY"
        self.assertEqual([r["id"] for r in evaluate("studio", record)], ["HTTP_CSP"])

    def test_open_policies_and_wrong_mime_types(self):
        cases = [
            ("Content-Type", "text/plain", "TYPE"),
            ("X-Content-Type-Options", "other", "NOSNIFF"),
            ("Strict-Transport-Security", "max-age=0", "HSTS"),
            ("Referrer-Policy", "no-referrer, unsafe-url", "REFERRER"),
            ("Content-Security-Policy", "default-src *", "CSP_OPEN"),
            ("Content-Security-Policy", "script-src 'unsafe-inline'", "CSP_OPEN"),
            ("Content-Security-Policy", "script-src 'self'; script-src-elem https:", "CSP_OPEN"),
            ("Content-Security-Policy", "default-src 'self'; frame-ancestors *", "FRAME"),
            ("Permissions-Policy", "camera=*, microphone=()", "CAMERA"),
            ("Permissions-Policy", "camera=(), microphone=*", "MICROPHONE"),
        ]
        for field, value, expected in cases:
            with self.subTest(field=field, expected=expected):
                issues = evaluate("studio", {**GOOD, field: value, "X-Frame-Options": "DENY"})
                self.assertIn(("HTTP_" + expected, "error"), [(i["id"], i["level"]) for i in issues])

    def test_hsts_short_and_ambiguous_values(self):
        for value in ("max-age=31535999", "max-age=200;max-age=900", "max-age=abc"):
            issues = evaluate("studio", {**GOOD, "Strict-Transport-Security": value})
            self.assertEqual([(i["id"], i["level"]) for i in issues], [("HTTP_HSTS", "warn")])

    def test_header_values_are_private(self):
        marker = "SYNTH_PRIVATE_MARKER"
        original = {**GOOD, "Set-Cookie": marker, "content-type": marker,
                    "Referrer-Policy": marker, "X-Frame-Options": marker + "\n"}
        before = original.copy()
        findings = evaluate("studio", original)
        self.assertIn("HTTP_INPUT", [i["id"] for i in findings])
        self.assertNotIn(marker.lower(), str(findings).lower())
        self.assertEqual(original, before)

    def test_unknown_site_is_rejected(self):
        with self.assertRaises(ValueError):
            evaluate("unknown", GOOD)


if __name__ == "__main__":
    unittest.main()
