"""Sadece kayıtlı ana sayfanın olağan HTTPS yanıtını doğrular."""
from http.client import HTTPSConnection, HTTPException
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
        return evaluate(site, safe), stats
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
    sys.exit(int(any(i["level"] == "error" for i in issues)))
