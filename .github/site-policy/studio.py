"""Erashu Studio'nun yerel yayın paketi için çevrimdışı kabul kuralları."""

from html.parser import HTMLParser
from pathlib import Path
import re
import stat


DOMAIN = "erashustudio.com"
HOME = {"index.html", "en.html"}
PAGES = HOME | {"gizlilik.html", "privacy.html", "arcade/index.html", "arcade/oyunlar.html", "arcade/sosyal.html"} | {
    slug + ending for slug in ("aether-leap", "aks-a-lot", "hatirlatici", "parazit-yeni", "qr-menu")
    for ending in (".html", "-en.html")
}


def _policy(value, home):
    """Kaynak izinlerini karşılaştırır. Yönerge sırası önemsizdir."""
    directives = {}
    for part in value.split(";"):
        tokens = part.split()
        if tokens:
            key = tokens[0].lower()
            if key in directives:
                return False, False
            directives[key] = set(tokens[1:])
    expected = {
        "default-src": {"'self'"}, "script-src": {"'self'"},
        "connect-src": {"'self'", "https://formsubmit.co"} if home else {"'self'"},
        "object-src": {"'none'"}, "base-uri": {"'none'"},
        "form-action": {"'none'"}, "frame-src": {"'none'"},
    }
    # Optional GA4 profile. No other external script or collection hosts.
    if "https://www.googletagmanager.com" in directives.get("script-src", set()):
        expected["script-src"].add("https://www.googletagmanager.com")
        expected["connect-src"].update({
            "https://www.google-analytics.com", "https://*.google-analytics.com",
            "https://*.analytics.google.com", "https://www.googletagmanager.com",
        })
    style = directives.pop("style-src", set())
    permitted = style in ({"'self'"}, {"'self'", "'unsafe-inline'"})
    for key, upper in (("img-src", {"'self'", "data:", "blob:"}),
                       ("media-src", {"'self'", "blob:"})):
        permitted &= "'self'" in directives.get(key, {"'self'"})
        permitted &= directives.pop(key, {"'self'"}) <= upper
    for key in ("font-src", "worker-src", "manifest-src", "child-src", "script-src-elem",
                "style-src-elem", "script-src-attr", "style-src-attr"):
        if key in directives:
            permitted &= directives.pop(key) in ({"'none'"}, {"'self'"})
    return permitted and directives == expected, "'unsafe-inline'" in style


def _local(value, ext):
    # Kaynaklar site kökünde veya ilgili HTML ile aynı klasörde bulunur.
    return bool(re.fullmatch(r"(?:/|\./)?[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\." + ext +
                             r"(?:\?[a-zA-Z0-9=&._-]+)?", value))


class _Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.head = self.loaded = self.in_form = False
        self.csp, self.referrers, self.canonicals = [], [], []
        self.forms, self.controls, self.problems = [], [], set()
        self.blank_links = self.scripts = self.stylesheets = 0

    def handle_starttag(self, tag, attrs):
        a = {k: v or "" for k, v in attrs}
        rel = set(a.get("rel", "").lower().split())
        if len(attrs) != len(a) and tag in {"meta", "script", "link", "form", "input", "textarea", "a"}:
            self.problems.add(("DUPLICATE", "Aynı HTML niteliğini birden fazla kez kullanmayın."))
        if tag == "head":
            self.head = True
        if tag in {"body", "link", "script", "style", "img", "iframe", "audio", "video", "object", "embed"}:
            self.loaded = True
        if tag == "meta":
            value = a.get("content", "").strip()
            if a.get("http-equiv", "").lower() == "content-security-policy":
                self.csp.append(value if self.head and not self.loaded else "")
            if a.get("name", "").lower() == "referrer":
                self.referrers.append(value.lower() if self.head and not self.loaded else "")
        if tag == "link" and "canonical" in rel:
            self.canonicals.append(a.get("href") if self.head else None)
        if tag == "script" and not ("src" not in a and a.get("type") == "application/ld+json"):
            self.scripts += 1
            if not _local(a.get("src", ""), r"m?js"):
                self.problems.add(("SCRIPT", "Betikler yalnızca yerel JS dosyalarından yüklenmelidir."))
        if tag == "link" and "stylesheet" in rel:
            self.stylesheets += 1
            if not _local(a.get("href", ""), "css"):
                self.problems.add(("CSS", "Yalnızca yerel CSS dosyalarına başvurun."))
        if tag == "style":
            self.problems.add(("CSS", "Stil bloğunu yerel CSS dosyasına taşıyın."))
        if a.get("target", "").lower() == "_blank":
            self.blank_links += 1
            if not {"noopener", "noreferrer"} <= rel or "opener" in rel:
                self.problems.add(("LINK", "Yeni sekme bağlantısına noopener ve noreferrer ekleyin."))
        if tag == "form":
            self.forms.append(a)
            self.in_form = True
        if self.in_form and tag in {"input", "textarea"}:
            self.controls.append((tag, a))
        if "formaction" in a or "formmethod" in a or "formnovalidate" in a:
            self.problems.add(("FORM_OVERRIDE", "Alanlar formun gönderim ayarlarını değiştirmemelidir."))

    def handle_endtag(self, tag):
        if tag == "head":
            self.head = False
        if tag == "form":
            self.in_form = False

    def valid_form(self):
        if len(self.forms) != 1 or self.in_form:
            return False
        form = self.forms[0]
        if (form.get("id") != "brief-form" or form.get("method") != "dialog"
                or "action" in form or "novalidate" in form):
            return False
        for name, tag, ident, length in (("email", "input", "reply", "254"),
                                         ("message", "textarea", "idea", "1200")):
            matches = [(t, a) for t, a in self.controls if a.get("name") == name]
            if len(matches) != 1:
                return False
            t, a = matches[0]
            if (t != tag or a.get("id") != ident or "required" not in a
                    or a.get("maxlength") != length or "disabled" in a
                    or (name == "email" and a.get("type") != "email")):
                return False
        return sum(t == "input" and a.get("name") == "_honey" and "hidden" in a
                   for t, a in self.controls) == 1


def _linked(info):
    return stat.S_ISLNK(info.st_mode) or bool(
        getattr(info, "st_file_attributes", 0) & stat.FILE_ATTRIBUTE_REPARSE_POINT
    )


def check(root: Path) -> tuple[list[dict], dict]:
    """Sadece beklenen HTML ve CNAME dosyalarını okur. URL'leri açmaz."""
    root = Path(root)
    stats = dict.fromkeys(("pages", "csp", "referrer", "canonical", "stylesheets", "scripts",
                           "blank_links", "forms", "inline_style_pages"), 0)
    findings = []

    def report(rule, file, detail, level="error"):
        findings.append(dict(id="STUDIO_" + rule, file=file, level=level, detail=detail))

    try:
        info = root.lstat()
        if _linked(info) or not stat.S_ISDIR(info.st_mode):
            raise NotADirectoryError()
        files, folders = set(), [root]
        while folders:
            folder = folders.pop()
            for path in folder.iterdir():
                info = path.lstat()
                if _linked(info):
                    continue
                if stat.S_ISDIR(info.st_mode):
                    if folder != root or path.name.lower() not in {".git", ".github"}:
                        folders.append(path)
                elif stat.S_ISREG(info.st_mode):
                    files.add(path.relative_to(root).as_posix())
    except OSError:
        report("ROOT", ".", "Yayın klasörü bağlantısız ve okunabilir olmalıdır.")
        return findings, stats
    for name in sorted(files - PAGES):
        if name.lower().endswith((".html", ".htm")):
            report("EXTRA", name, "Sayfa onaylı yayın listesinde bulunmuyor.")
    for name in sorted(PAGES | {"CNAME"}):
        try:
            if name not in files:
                raise FileNotFoundError()
            path = root / name
            info = path.lstat()
            if _linked(info) or not stat.S_ISREG(info.st_mode):
                raise OSError()
            data = path.read_text(encoding="utf-8-sig")
        except (OSError, UnicodeError):
            report("FILE", name, "Beklenen UTF-8 dosyası eksik veya okunamıyor.")
            continue
        if name == "CNAME":
            if data.strip() != DOMAIN:
                report("DOMAIN", name, "CNAME yalnızca erashustudio.com içermelidir.")
            continue
        page = _Page()
        page.feed(data)
        page.close()
        stats["pages"] += 1
        for key in ("scripts", "stylesheets", "blank_links"):
            stats[key] += getattr(page, key)
        stats["forms"] += len(page.forms)
        for code, detail in sorted(page.problems):
            report(code, name, detail)
        policy, inline = _policy(page.csp[0], name in HOME) if len(page.csp) == 1 else (False, False)
        stats["inline_style_pages"] += int(inline)
        if policy:
            stats["csp"] += 1
        else:
            report("CSP", name, "Kaynaklardan önce tek CSP meta etiketi ve onaylı izin listesi gerekir.")
        if page.referrers == ["no-referrer"]:
            stats["referrer"] += 1
        else:
            report("REFERRER", name, "Kaynaklardan önce no-referrer politikası gereklidir.")
        if page.canonicals == ["https://" + DOMAIN + "/" + ("" if name == "index.html" else name)]:
            stats["canonical"] += 1
        else:
            report("CANONICAL", name, "Sayfanın HTTPS kanonik bağlantısını doğrulayın.")
        if (name in HOME and not page.valid_form()) or (name not in HOME and page.forms):
            report("FORM", name, "Formu yalnızca ana sayfalarda kullanın. E-posta, mesaj, gönderim "
                   "yöntemi ve gizli alan ayarlarını doğrulayın.")
    if stats["inline_style_pages"]:
        report("INLINE_STYLE", ".", f'{stats["inline_style_pages"]} sayfada style-src satır içi '
               "stillere izin veriyor. Yerel CSS ile uyumluluğu sınayıp bu izni kaldırın.", "warn")
    return findings, stats
