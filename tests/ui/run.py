import sys as _s; _s.stdout.reconfigure(encoding="utf-8")
"""Checagem de UI com Playwright.
Uso: python tests/ui/run.py <cenario.js> [saida.png] [arquivo_para_input ...]
O cenário é JS assíncrono executado na página (recebe `files` = nomes enviados ao input #__f).
Imprime o retorno do cenário e os erros do console; sai com 1 se houver erro."""
import sys, os, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H.extensions_map[".wasm"] = "application/wasm"
socketserver.TCPServer.handle_error = lambda *a: None
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
scen = open(sys.argv[1], encoding="utf-8").read()
shot = sys.argv[2] if len(sys.argv) > 2 else None
uploads = sys.argv[3:]
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": int(os.environ.get("VW", 412)), "height": 860}, device_scale_factor=2, has_touch=os.environ.get("MOBILE")=="1", is_mobile=os.environ.get("MOBILE")=="1")
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("try{if(!localStorage.getItem('__seeded')){localStorage.clear();localStorage.setItem('__seeded','1')}}catch(e){}")
    pg.goto(url); pg.wait_for_timeout(1500)
    if uploads:
        pg.evaluate("()=>{const i=document.createElement('input');i.type='file';i.id='__f';i.multiple=true;i.style.display='none';document.body.appendChild(i)}")
        pg.set_input_files("#__f", [os.path.abspath(u) for u in uploads])
    out = pg.evaluate("async (files) => { " + scen + " }", [os.path.basename(u) for u in uploads])
    pg.wait_for_timeout(500)
    if shot: pg.screenshot(path=shot)
    b.close()
srv.shutdown()
print("RESULT:", json.dumps(out, ensure_ascii=False))
print("ERRORS:", json.dumps(errs, ensure_ascii=False))
sys.exit(1 if errs else 0)
