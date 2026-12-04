#!/usr/bin/env python3
"""Cache busting: adds ?v=<content hash> to local .js/.css links in every .html page.
Run before each commit: python3 stamp.py. A changed file gets a new link, so phones fetch the fresh copy."""
import hashlib, os, re, glob
ROOT = os.path.dirname(os.path.abspath(__file__))
PAT = re.compile(r'((?:src|href)=")([^":?#]+\.(?:js|css))(?:\?v=[0-9a-f]+)?(")')
def ver(path):
    with open(os.path.join(ROOT, path), "rb") as f: return hashlib.sha1(f.read()).hexdigest()[:8]
for page in glob.glob(os.path.join(ROOT, "*.html")):
    s = open(page, encoding="utf-8").read()
    def rep(m):
        p = m.group(2)
        if not os.path.isfile(os.path.join(ROOT, p)): return m.group(0)
        return m.group(1) + p + "?v=" + ver(p) + m.group(3)
    n = PAT.sub(rep, s)
    if n != s: open(page, "w", encoding="utf-8").write(n); print("stamped", os.path.basename(page))
