"""Kaydedilmiş bir HTTPS HTML yanıtı için yerel kabul kuralları.

Örnek kullanım: from headers import evaluate
               bulgular = evaluate("studio", kayitli_basliklar)

Bu modül istek yapmaz. Başlık sözlüğü tek bir son yanıtı temsil etmelidir.
HTML içindeki meta CSP, yanıt başlığıyla aynı kapsamda değildir. Özellikle
frame-ancestors meta üzerinden uygulanmadığı için çerçeve kuralı ayrıca aranır.
"""

import re

_YEAR = 31_536_000  # Proje önerisi.
_REFERRERS = {
    "no-referrer", "no-referrer-when-downgrade", "same-origin", "origin",
    "strict-origin", "origin-when-cross-origin", "strict-origin-when-cross-origin",
    "unsafe-url",
}
_FIELDS = {
    "strict-transport-security", "x-content-type-options", "content-type",
    "referrer-policy", "content-security-policy", "x-frame-options",
    "permissions-policy",
}


def _directives(value):
    result = {}
    for part in value.split(";"):
        words = part.lower().split()
        if words:
            result.setdefault(words[0], words[1:])  # İlk bildirim geçerli.
    return result


def evaluate(site: str, headers: dict[str, str]) -> list[dict]:
    """Erashu Studio için başlık değerlerini rapora aktarmadan bulguları döndürür."""
    if site not in ("studio",) or not isinstance(headers, dict):
        raise ValueError("Site kodunu ve başlık sözlüğünü doğrulayın.")
    findings = []

    def add(code, detail, level="warn"):
        findings.append(dict(id="HTTP_" + code, level=level,
                             file=site + "/headers", detail=detail))

    h = {}
    for key, value in headers.items():
        if not isinstance(key, str) or key.lower() not in _FIELDS:
            continue
        name = key.lower()
        if (not isinstance(value, str) or name in h
                or any(c in value for c in "\r\n\0")):
            add("INPUT", "Başlık kaydı tekil ve geçerli olmalıdır. Son yanıtı ayrı kaydedin.", "error")
            continue
        h[name] = value.strip().lower()

    content = h.get("content-type", "").split(";", 1)[0].strip()
    if not content:
        add("TYPE", "HTML yanıtının içerik türünü belirtin.")
    elif content not in {"text/html", "application/xhtml+xml"}:
        add("TYPE", "Bu kayıt HTML sayfası için beklenen içerik türünü taşımıyor.", "error")

    sniff = h.get("x-content-type-options")
    if sniff != "nosniff":
        add("NOSNIFF", "X-Content-Type-Options için nosniff kullanın.",
            "error" if sniff is not None else "warn")

    sts = h.get("strict-transport-security", "")
    ages = [item.strip() for item in sts.split(";") if re.match(r"\s*max-age\b", item)]
    age = re.fullmatch(r'max-age\s*=\s*([0-9]+)|max-age\s*=\s*"([0-9]+)"', ages[0]) if len(ages) == 1 else None
    if not age:
        add("HSTS", "HTTPS yanıtında HSTS için tek ve geçerli bir max-age tanımlayın.")
    else:
        seconds = (age[1] or age[2]).lstrip("0")
        if not seconds:
            add("HSTS", "HSTS kapatılmış. HTTPS sürekliliğini doğrulayıp etkinleştirin.", "error")
        elif len(seconds) < 9 and int(seconds) < _YEAR:
            add("HSTS", "HTTPS sürekliliğini doğruladıktan sonra HSTS süresini bir yıla yükseltmeyi değerlendirin.")

    refs = [t.strip() for t in h.get("referrer-policy", "").split(",")]
    policy = next((t for t in reversed(refs) if t in _REFERRERS), None)
    if policy not in {"no-referrer", "strict-origin-when-cross-origin"}:
        add("REFERRER", "Referrer-Policy için no-referrer veya strict-origin-when-cross-origin seçin.",
            "error" if policy == "unsafe-url" else "warn")

    csp = h.get("content-security-policy", "")
    directives = _directives(csp)
    if not csp:
        add("CSP", "Uygulanan bir CSP yanıt başlığı ekleyin. HTML meta etiketi aynı kapsamı sağlamaz.")
    elif "," in csp:
        add("CSP", "Birden çok CSP politikasının birlikte uygulanan etkisini ayrıca doğrulayın.")
        directives = {}
    else:
        scripts = directives.get("script-src", directives.get("default-src"))
        if scripts is None:
            add("CSP", "CSP içinde komut dosyası kaynaklarını açıkça sınırlayın.")
        for sources in [scripts, directives.get("script-src-elem"), directives.get("script-src-attr")]:
            if sources is None:
                continue
            has_token = any(re.fullmatch(r"'(?:nonce-|sha(?:256|384|512)-)[a-z0-9+/_=-]+'", s) for s in sources)
            if (set(sources) & {"*", "http:", "https:", "data:", "'unsafe-eval'"}
                    or ("'unsafe-inline'" in sources and not has_token)):
                add("CSP_OPEN", "Komut dosyaları için geniş izinleri kaldırıp güvenilir kaynakları sınırlandırın.", "error")
                break

    ancestors = directives.get("frame-ancestors")
    if ancestors is None:
        if h.get("x-frame-options") not in {"deny", "sameorigin"}:
            add("FRAME", "CSP yanıtında frame-ancestors ile gömmeyi sınırlayın veya X-Frame-Options kullanın.")
    elif set(ancestors) & {"*", "https:", "http:"}:
        add("FRAME", "Çerçeveye yerleştirme iznini belirlenmiş kaynaklarla sınırlandırın.", "error")
    elif ancestors not in (["'none'"], ["'self'"]):
        add("FRAME", "Çerçeveye yerleştirme kuralındaki kaynakları ayrıca onaylayın.")

    permissions = h.get("permissions-policy", "").split(",")
    for name, label in (("camera", "Kamera"), ("microphone", "Mikrofon")):
        values = [val.strip() for item in permissions for key, sep, val in [item.partition("=")]
                  if sep and key.strip() == name]
        if len(values) != 1 or not re.fullmatch(r"\(\s*\)", values[0]):
            broad = any(v == "*" or re.fullmatch(r"\(\s*\*\s*\)", v) for v in values)
            add(name.upper(), label + " yetkisini Permissions-Policy ile kapatın.",
                "error" if broad else "warn")
    return findings
