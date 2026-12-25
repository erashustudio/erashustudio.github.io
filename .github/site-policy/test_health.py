from unittest import TestCase
from unittest.mock import patch
import ssl
import health


class HomeTests(TestCase):
    @patch("health.HTTPSConnection")
    def test_public_root_only(self, connect):
        response = connect.return_value.getresponse.return_value
        response.status = 200
        response.getheader.side_effect = {"Content-Type": "text/html", "Set-Cookie":"DO-NOT-LOG"}.get
        issues, stats = health.health("studio")
        self.assertEqual(connect.call_args.args, ("erashustudio.com", 443))
        self.assertEqual(connect.return_value.request.call_args.args, ("GET", "/"))
        self.assertEqual(stats["checked_headers"], 1)
        self.assertNotIn("DO-NOT-LOG", str((issues, stats)))
        connect.return_value.close.assert_called_once()

    @patch("health.HTTPSConnection")
    def test_no_redirect(self, connect):
        connect.return_value.getresponse.return_value.status = 302
        issues, stats = health.health("studio")
        self.assertEqual(issues[0]["id"], "HOME_STATUS")
        self.assertEqual(connect.return_value.request.call_count, 1)

    @patch("health.HTTPSConnection")
    def test_tls_failure(self, connect):
        connect.return_value.request.side_effect = ssl.SSLCertVerificationError()
        self.assertFalse(health.health("studio")[1]["tls"])

    @patch("health.HTTPSConnection")
    def test_connection_failure(self, connect):
        connect.return_value.request.side_effect = OSError()
        issues, stats = health.health("studio")
        self.assertEqual(issues[0]["id"], "HOME_UNAVAILABLE")
        self.assertIsNone(stats["tls"])

    def test_reject_site_outside_registry(self):
        with self.assertRaises(KeyError):
            health.health("example.invalid")
