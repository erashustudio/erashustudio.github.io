"""Sadece kayıtlı ana sayfanın olağan HTTPS yanıtını doğrular."""
from http.client import HTTPSConnection, HTTPException
import json
from pathlib import Path
import ssl
import sys
from headers import evaluate

HOSTS = {"studio": "erashustudio.com"}


def health(site):
    host = HOSTS[site]
    conn = HTTPSConnection(host, 443, timeout=12, context=ssl.create_default_context())
    def issue(code, detail):
        return dict(id=code, level="error", file=host, detail=detail)
    try:
        conn.request("GET", "/", headers={"User-Agent":"SitePolicy/1.0", "Accept":"text/html"})
        response = conn.getresponse()
        stats = {"host":host, "status":response.status, "tls":True}
        if response.status != 200:
            return [issue("HOME_STATUS", "Ana sayfada HTTP 200 alınamadı. Yönlendirmeler izlenmez.")], stats
        names = ("Content-Type", "Content-Security-Policy", "Referrer-Policy", "X-Frame-Options",
                 "X-Content-Type-Options", "Strict-Transport-Security", "Permissions-Policy")
        safe = {name: response.getheader(name) for name in names if response.getheader(name) is not None}
        stats["checked_headers"] = len(safe)
        findings = evaluate(site, safe)
        rules = json.loads(Path(__file__).with_name("response-headers.json").read_text(encoding="utf8"))
        expected = rules["rules"][0]["action_parameters"]["headers"]
        missing = [k for k in expected if k not in safe]
        changed = [k for k in expected if k in safe and safe[k].strip() != expected[k]["value"]]
        stats.update(missing_headers=missing, changed_headers=changed)
        for keys, code, reason in ((missing, "MISSING", "Eksik başlıklar"),
                                    (changed, "DIFF", "Hedef değerden farklı başlıklar")):
            if keys:
                findings.append(dict(id="EDGE_"+code, level="warn", file=host,
                                     detail=reason + " · " + ", ".join(keys)))
        return findings, stats
    except ssl.SSLCertVerificationError:
        return [issue("HOME_CERT", "TLS sertifikası doğrulanamadı.")], {"host":host,"tls":False}
    except (OSError, HTTPException):
        return [issue("HOME_UNAVAILABLE", "Bağlantı kurulamadı. Sonuç belirsiz, ağ bağlantısını doğrulayın.")], {"host":host,"tls":None}
    finally:
        conn.close()


if __name__ == "__main__":
    issues, stats = health("studio")
    print(stats)
    for item in issues:
        print(f'[{item["level"]}] {item["id"]} · {item["detail"]}')
        if item["id"] in ("EDGE_MISSING", "EDGE_DIFF"):
            print("::warning title=Erashu HTTPS::" + item["detail"])
    sys.exit(int(any(i["level"] == "error" for i in issues)))
