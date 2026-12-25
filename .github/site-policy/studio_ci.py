"""Erashu Studio yayın kuralları. Uygulama kodunu çalıştırmaz."""
import json
from pathlib import Path
import subprocess
import sys
from studio import check

HERE = Path(__file__).resolve().parent


def release(root, repository=False):
    result = subprocess.run(
        ["node", str(HERE / "release-run.mjs"), str(root), "repository" if repository else "release"],
        cwd=HERE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=45, check=True,
    )
    return json.loads(result.stdout)


def audit(root):
    issues = release(root, repository=True)
    html, stats = check(root)
    issues.extend(html)
    for name in ("app.js", "glimpse.js", "viewer.js", "hosts.js", "leap.js", "menu-demo.js",
                 "pond.js", "rem-showcase.js", "style.css", "glimpse.css", "pages.css",
                 "menu-demo.css", "rem-showcase.css", "studio.css", "sitemap.xml", "robots.txt"):
        path = root / name
        if path.is_symlink() or not path.is_file() or not path.stat().st_size:
            issues.append(dict(id="STUDIO_ASSET", level="error", file=name,
                               detail="Gerekli yayın dosyası eksik veya boş."))
    return issues, stats


def show(issues):
    for item in issues:
        safe = json.dumps(item["file"], ensure_ascii=True)
        print(f'[{item["level"]}] {item["id"]} · {safe} · {item["detail"]}')
    return any(i["level"] == "error" for i in issues)


if __name__ == "__main__":
    try:
        findings, counts = audit(Path.cwd())
        print(json.dumps(counts, sort_keys=True))
        sys.exit(int(show(findings)))
    except (OSError, ValueError, subprocess.SubprocessError):
        print("Kontrol tamamlanamadı. Python, Node.js ve yayın klasörünü doğrulayın.")
        sys.exit(2)
