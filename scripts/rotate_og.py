#!/usr/bin/env python3
"""og:image 랜덤 로테이션.

`assets/img/og-trial*.png` 풀에서 지금 index.html이 가리키는 이미지가 아닌 것을
랜덤으로 골라 index.html의 og:image · twitter:image content를 같은 URL로 교체한다.
나머지 메타·본문은 손대지 않는다.
GitHub Actions(.github/workflows/og-rotate.yml)에서 3시간마다 실행된다.
"""
import glob
import os
import random
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "index.html")
IMG_DIR = os.path.join(ROOT, "assets", "img")
BASE_URL = "https://monk-music.github.io/trial/assets/img/"

OG_RE = re.compile(r'(<meta property="og:image" content="' + re.escape(BASE_URL) + r')([^"]+)(">)')
TW_RE = re.compile(r'(<meta name="twitter:image" content="' + re.escape(BASE_URL) + r')([^"]+)(">)')


def main():
    with open(INDEX, encoding="utf-8", newline="") as f:
        html = f.read()

    m = OG_RE.search(html)
    if not m:
        print("og:image meta not found in index.html", file=sys.stderr)
        return 1
    cur = m.group(2)

    pool = sorted(os.path.basename(p) for p in glob.glob(os.path.join(IMG_DIR, "og-trial*.png")))
    cands = [p for p in pool if p != cur]
    if not cands:
        print("no candidate images in assets/img", file=sys.stderr)
        return 1

    new = random.choice(cands)

    html2, n_og = OG_RE.subn(lambda mm: mm.group(1) + new + mm.group(3), html, count=1)
    html2, n_tw = TW_RE.subn(lambda mm: mm.group(1) + new + mm.group(3), html2)
    if n_og != 1 or n_tw != 1:
        print("unexpected meta count og=%d twitter=%d" % (n_og, n_tw), file=sys.stderr)
        return 1

    if html2 != html:
        with open(INDEX, "w", encoding="utf-8", newline="") as f:
            f.write(html2)

    print("og:image %s -> %s (pool %d장)" % (cur, new, len(pool)))

    gh_out = os.environ.get("GITHUB_OUTPUT")
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as f:
            f.write("changed=true\nold=%s\nnew=%s\n" % (cur, new))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
