"""Verify the intended edge policy and the separate browser fallback offline."""
import json
from pathlib import Path
from unittest import TestCase
from unittest.mock import patch

from headers import evaluate
import health
from studio import HOME, PAGES, _Page

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
POLICY = json.loads((HERE / 'response-headers.json').read_text(encoding='utf8'))


def values(index):
    return {k: v['value'] for k, v in POLICY['rules'][index]['action_parameters']['headers'].items()}


class ResponsePolicyTests(TestCase):
    def test_scope(self):
        self.assertEqual(POLICY['kind'], 'zone')
        self.assertEqual(POLICY['phase'], 'http_response_headers_transform')
        self.assertEqual(len(POLICY['rules']), 2)
        prefix = '(http.host eq "erashustudio.com" and ssl) and '
        contact = '(http.request.uri.path in {"/" "/index" "/index.html" "/en" "/en.html"})'
        for idx, rule in enumerate(POLICY['rules']):
            self.assertEqual(rule['expression'], prefix + ('not ' if idx else '') + contact)
            self.assertEqual(rule['action'], 'rewrite')
            self.assertIs(rule['enabled'], True)
            self.assertTrue(all(v['operation'] == 'set' for v in rule['action_parameters']['headers'].values()))

    def test_six_headers(self):
        for idx in (0, 1):
            headers = values(idx)
            self.assertEqual(len(headers), 6)
            self.assertEqual(headers['X-Frame-Options'], 'DENY')
            self.assertEqual(headers['Referrer-Policy'], 'no-referrer')
            self.assertEqual(headers['Strict-Transport-Security'], 'max-age=31536000')
            self.assertIn('geolocation=()', headers['Permissions-Policy'])
            self.assertEqual(evaluate('studio', {'Content-Type':'text/html', **headers}), [])

    def test_html_matches_rules(self):
        for name in sorted(PAGES):
            with self.subTest(page=name):
                data = (ROOT / name).read_text(encoding='utf8')
                self.assertNotRegex(data, r"(?i)\s(?:style|on[a-z]+)\s*=")
                page = _Page()
                page.feed(data)
                page.close()
                self.assertEqual(len(page.csp), 1)
                self.assertEqual(page.referrers, ['no-referrer'])
                self.assertNotIn("'unsafe-inline'", page.csp[0])
                self.assertIn("style-src-attr 'none'", page.csp[0])
                self.assertIn("script-src-attr 'none'", page.csp[0])
                header = values(0 if name in HOME else 1)['Content-Security-Policy']
                if name == 'arcade/sosyal.html':
                    self.assertEqual(page.csp[0], "default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self'; style-src-attr 'none'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; form-action 'none'")
                    # Room pages use the shared opt-in control, with no third-party collection.
                    stats = (ROOT / 'stats.js').read_text(encoding='utf8')
                    self.assertIn("if(!live||!choice.studio)", stats)
                    self.assertIn("if(live&&!social)", stats)
                    self.assertIn("if(social&&new URLSearchParams(location.search).get('cihaz')==='1')return", stats)
                    self.assertIn("fetch('/_studio/metrics'", stats)
                    self.assertNotIn('googletagmanager', data)
                    self.assertIn("frame-ancestors 'none'", header)
                else:
                    self.assertEqual(header, page.csp[0] + "; frame-ancestors 'none'")
                self.assertEqual('https://formsubmit.co' in header, name in HOME)
                self.assertIn('https://www.googletagmanager.com', header)
                self.assertEqual(data.count('src="/stats.js?'), 1)

    def test_style_compatibility(self):
        for path in ROOT.glob('*.js'):
            self.assertNotRegex(path.read_text(encoding='utf8'), r"""(?i)\.cssText\s*=|\.setAttribute\(\s*['"]style['"]""")
        self.assertIn('.studio-icon-defs{position:absolute}', (ROOT / 'style.css').read_text(encoding='utf8'))

    @patch('health.HTTPSConnection')
    def test_live_check_detects_each_missing_header(self, connect):
        response = connect.return_value.getresponse.return_value
        response.status = 200
        headers = {'Content-Type':'text/html', **values(0)}
        response.getheader.side_effect = headers.get
        self.assertEqual(health.health('studio')[0], [])
        for key in values(0):
            with self.subTest(header=key):
                response.getheader.side_effect = {k:v for k,v in headers.items() if k != key}.get
                issues, stats = health.health('studio')
                self.assertIn(key, stats['missing_headers'])
                self.assertTrue(issues)
        response.getheader.side_effect = dict(headers, **{'X-Frame-Options':'SAMEORIGIN'}).get
        self.assertIn('X-Frame-Options', health.health('studio')[1]['changed_headers'])
