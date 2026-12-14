"""Gera downloads/Dojo-Memoria-Notebook.zip e downloads/Dojo-Memoria-Portatil.html.
Uso:  python tools/build-downloads.py
"""
import base64
import json
import os
import re
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DL = os.path.join(ROOT, "downloads")
WEB = ["index.html", "manifest.json", "sw.js", "Iniciar Dojo (App).bat", "CREDITOS.md", "CREDITOS-LPC.md", "css", "js", "vendor", "assets"]


def rd(rel, mode="r"):
    with open(os.path.join(ROOT, rel), mode, **({} if "b" in mode else {"encoding": "utf-8"})) as f:
        return f.read()


def web_files():
    for item in WEB:
        p = os.path.join(ROOT, item)
        if os.path.isfile(p):
            yield item
        else:
            for dp, _, fs in os.walk(p):
                for f in fs:
                    yield os.path.relpath(os.path.join(dp, f), ROOT).replace("\\", "/")


def build_zip():
    out = os.path.join(DL, "Dojo-Memoria-Notebook.zip")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for rel in web_files():
            z.write(os.path.join(ROOT, rel), "Dojo-da-Memoria/" + rel)
    return out


def inline_script(code):
    return "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>"


def build_portable():
    html = rd("index.html")

    # Fontes em base64
    fonts = rd("vendor/fonts/fonts.css")
    fonts = re.sub(r"url\(([^)]+\.woff2)\)",
                   lambda m: "url(data:font/woff2;base64,%s)" % base64.b64encode(rd("vendor/fonts/" + m.group(1), "rb")).decode(),
                   fonts)
    html = html.replace('<link rel="stylesheet" href="vendor/fonts/fonts.css">', "<style>\n" + fonts + "</style>")
    html = re.sub(r'<link rel="stylesheet" href="(css/[^"?]+)(\?[^"]*)?">', lambda m: "<style>\n" + rd(m.group(1)) + "\n</style>", html)
    html = re.sub(r'<link rel="manifest"[^>]*>\n?', "", html)
    html = re.sub(r'href="(assets/icons/[^"]+\.png)"', lambda m: 'href="data:image/png;base64,%s"' % base64.b64encode(rd(m.group(1), "rb")).decode(), html)

    # PDF.js embutido (o worker roda na própria página quando aberto via file://)
    pdf = inline_script(rd("vendor/pdf.min.js")) + "\n" + inline_script(rd("vendor/pdf.worker.min.js"))
    html = re.sub(r'<script src="vendor/lucide-lite.js[^"]*"></script>',
                  lambda m: inline_script(rd("vendor/lucide-lite.js")) + "\n" + pdf, html)
    html = re.sub(r'<script src="vendor/confetti.browser.js[^"]*"></script>', lambda m: inline_script(rd("vendor/confetti.browser.js")), html)
    html = re.sub(r'<script src="vendor/dicebear.min.js[^"]*"></script>', lambda m: inline_script(rd("vendor/dicebear.min.js")), html)

    # Imagens e sons do jogo viram data URIs (window.GAME_ASSETS, lido por Art.url)
    mime = {".webp": "image/webp", ".png": "image/png", ".ogg": "audio/ogg"}
    ga = {}
    for dp, _, fs in os.walk(os.path.join(ROOT, "assets")):
        for f in fs:
            rel = os.path.relpath(os.path.join(dp, f), ROOT).replace(os.sep, "/")
            ext = os.path.splitext(f)[1].lower()
            if ext in mime:
                ga[rel] = "data:%s;base64,%s" % (mime[ext], base64.b64encode(rd(rel, "rb")).decode())
    html = html.replace('<script src="js/v7-art.js', inline_script("window.GAME_ASSETS=" + json.dumps(ga) + ";") + '\n<script src="js/v7-art.js', 1)
    html = re.sub(r'<script src="(js/[^"?]+)(\?[^"]*)?"></script>', lambda m: inline_script(rd(m.group(1))), html)

    out = os.path.join(DL, "Dojo-Memoria-Portatil.html")
    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    return out


if __name__ == "__main__":
    os.makedirs(DL, exist_ok=True)
    for p in (build_zip(), build_portable()):
        print("%s  (%d KB)" % (p, os.path.getsize(p) // 1024))
