"""Gera js/v11-edital.js (window.EDITAL) a partir do sistema de estudo PMAL/CBMAL:
assuntos do edital (capivara/estudo_pmal), notas e configuração do cofre (Sistema PMAL) e fontes oficiais.

Uso: python tools/build-edital.py
"""
import datetime as dt
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ESTUDO = Path(os.environ.get("ESTUDO_PMAL") or r"C:\Users\Teteu\OneDrive\Desktop\capivara\estudo_pmal")
sys.path.insert(0, str(ESTUDO))
import estudo  # noqa: E402  (o próprio sistema de estudo: mesma divisão de assuntos e cadernos)

cfg = estudo.ler_config()
lista = estudo.sincronizar_notas(json.loads((ESTUDO / "assuntos.json").read_text(encoding="utf-8")), cfg)


def iso(v):
    d = estudo.data(v)
    return str(d) if d else None


assuntos = []
for a in lista:
    p = a["props"]
    notas = ""
    m = re.search(r"## Minhas anotações\n(.*?)\n## ", a["corpo"], re.S)
    if m:
        notas = m.group(1).strip()
        notas = "" if notas == "-" else notas
    assuntos.append({
        "id": a["id"], "p": a["prova"], "d": a["disciplina"], "n": a["n"], "t": a["titulo"], "c": a["conteudo"],
        "cad": estudo.caderno_do(a, cfg),
        "segue": a["segue"]["id"] if a.get("segue") else None,
        "iguais": [o["id"] for o in a.get("iguais", [])],
        "st": {"status": p.get("status") or "pendente", "estudado": iso(p.get("estudado_em")),
               "rev": p.get("revisoes_feitas") or 0, "ult": iso(p.get("ultima_revisao")),
               "ac": p.get("acertos") or 0, "er": p.get("erros") or 0, "nota": notas},
    })

# Fontes oficiais: "## Caderno: X" → lista de [rótulo, url]
fontes, atual = {}, "Editais"
txt = (estudo.SISTEMA / "📚 Fontes oficiais.md").read_text(encoding="utf-8")
for linha in txt.splitlines():
    h = re.match(r"##\s+(?:Caderno:\s*)?(.+)", linha)
    if h:
        atual = h.group(1).strip()
        continue
    urls = re.findall(r"https?://\S+", linha)
    base = re.sub(r"^\s*-\s*", "", linha.split("http")[0]).strip(" :·")
    for i, url in enumerate(urls):
        num = re.search(r"numero=(\d+)", url)
        rot = base if len(urls) == 1 else f"{base} ({'nº ' + num.group(1) if num else i + 1})"
        fontes.setdefault(atual, []).append([rot or url, url])

config = {
    "provas": {k: str(v) for k, v in cfg["provas"].items()},
    "estudar": cfg["estudar"],
    "semana": cfg["semana"],
    "horarios": cfg["horarios"],
    "dias_leves": sorted(cfg["dias_leves"]),
    "folgas": sorted(cfg["folgas"]),
    "reta_final_dias": cfg["reta_final_dias"],
    "revisoes_dias": cfg["revisoes_dias"],
    "taxa_minima": cfg["taxa_minima"],
    "max_revisoes_dia": cfg["max_revisoes_dia"],
    "materias": cfg["materias"],
    "cadernos": {k: {"url": v.get("url") or "", "materias": v["materias"]} for k, v in cfg["cadernos"].items()},
}
estado_arq = estudo.ESTADO
estado = json.loads(estado_arq.read_text(encoding="utf-8")) if estado_arq.exists() else {}
data = {
    "gerado": str(dt.date.today()), "assuntos": assuntos, "config": config, "fontes": fontes,
    "estado": {"planos": estado.get("planos", {}), "credito": estado.get("credito", {}),
               "minimos": estado.get("dias_minimos", [])},
    "exatas": sorted(estudo.EXATAS), "parecidas": estudo.PARECIDAS,
}
sys.path.insert(0, str(ROOT / "tools"))
import diario_erros  # noqa: E402
data["erros_cofre"] = diario_erros.ler()  # Diário de erros do cofre → cicatrizes

out = ROOT / "js" / "v11-edital.js"
out.write_text("/* Gerado por tools/build-edital.py — não edite à mão. Edital PMAL/CBMAL 2026 (Oficial CFO). */\n"
               "window.EDITAL = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print(f"{out.name}: {len(assuntos)} assuntos, {sum(len(v) for v in fontes.values())} fontes, {out.stat().st_size // 1024} KB")

# Mesmos dados para o Margem e o Esmerald (módulo ES em src/concurso-data.js).
OUTROS = [Path(r"C:\Users\Teteu\OneDrive\Desktop\Margem"), Path(r"C:\Users\Teteu\OneDrive\Desktop\capivara\Esmerald")]
for app in OUTROS:
    if (app / "src").is_dir():
        dst = app / "src" / "concurso-data.js"
        dst.write_text("// Gerado por dojo-memoria-v11/tools/build-edital.py — não edite à mão. Edital PMAL/CBMAL 2026 (Oficial CFO).\n"
                       "export const EDITAL = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
        print(f"{app.name}: {dst.relative_to(app)}")
