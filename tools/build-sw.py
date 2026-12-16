"""Regera a lista ASSETS e o CACHE_NAME do sw.js a partir das pastas e da versão do package.json.
Uso: python tools/build-sw.py"""
import json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
os.chdir(ROOT)
ver = json.load(open("package.json", encoding="utf-8"))["version"]
files = ["./", "./index.html", "./dojo.html", "./manifest.json"]
for d in ["css", "js", "vendor", "assets"]:
    acc = []
    for r, _, fs in os.walk(d):
        for f in fs:
            acc.append("./" + os.path.join(r, f).replace("\\", "/"))
    files += sorted(acc)
s = open("sw.js", "rb").read().decode("utf-8")
crlf = "\r\n" in s
s = re.sub(r'const CACHE_NAME = "[^"]*";', f'const CACHE_NAME = "vencerpg-v{ver.replace(".", "-")}-cache";', s, count=1)
s = re.sub(r"const ASSETS = \[.*?\];", "const ASSETS = [\n" + ",\n".join(f'  "{f}"' for f in files) + "\n];", s, count=1, flags=re.S)
s = s.replace("\r\n", "\n")
if crlf: s = s.replace("\n", "\r\n")
open("sw.js", "wb").write(s.encode("utf-8"))
print("sw.js:", len(files), "arquivos, cache", ver)
