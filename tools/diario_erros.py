"""Lê o Diário de erros do cofre (Projetos/Estudo/Concurso/Diário de erros) e devolve uma lista de erros.

Aceita os três formatos que existem lá:
  · exportação do QConcursos ("## ❌ Errei" + "### Questão Q123" + "(Gabarito Oficial)" / "(Sua Escolha - Incorreta)");
  · notas à mão ("ERROS" + "Questão 03" + alternativas com ==certa== e **marcada**);
  · listas Cebraspe ("# Errei: 7-8-9" + "## Questões:" + "7 - texto do item").
"""
import hashlib
import re
from pathlib import Path

PASTA = Path(r"C:\Users\Teteu\OneDrive\Desktop\T\Projeto\181026\Projetos\Estudo\Concurso\Diário de erros")

DISC = {
    "direito penal militar": "Penal Militar", "dpm": "Penal Militar", "direito processual penal militar": "Processo Penal Militar",
    "direito processual penal": "Processo Penal", "processo penal": "Processo Penal", "direito penal": "Direito Penal",
    "direito administrativo": "Direito Administrativo", "direito constitucional": "Direito Constitucional",
    "português": "Português", "língua portuguesa": "Português", "matemática": "Matemática", "biologia": "Biologia",
    "história e geografia de alagoas": "Alagoas", "alagoas": "Alagoas", "direitos humanos": "Direitos Humanos",
    "informática": "Informática", "física": "Física", "química": "Química",
}


def limpa(t):
    t = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", t)   # [[alvo|texto]] → texto
    t = re.sub(r"[*=_>`]+", "", t)
    t = re.sub(r"\s+", " ", t).strip(" -–:")
    return t


def frontmatter(txt):
    m = re.match(r"---\n(.*?)\n---\n", txt, re.S)
    fm = {}
    if not m:
        return fm, txt
    cur = None
    for ln in m.group(1).splitlines():
        kv = re.match(r"([\wçãõáéíóú_]+):\s*(.*)$", ln)
        if kv:
            cur = kv.group(1).lower()
            fm[cur] = [kv.group(2).strip()] if kv.group(2).strip() else []
        elif cur and ln.strip().startswith("-"):
            fm[cur].append(ln.strip()[1:].strip())
    return fm, txt[m.end():]


def disc_de(fm, arq):
    cands = list(fm.get("disciplina", [])) + [arq.parent.name.replace("Notas de erros ", "")]
    for c in cands:
        k = limpa(c).lower()
        if k in DISC:
            return DISC[k]
        for nome, d in DISC.items():
            if nome in k:
                return d
    return None


def blocos_questao(corpo):
    """Divide o texto em blocos que começam numa linha 'Questão ...'."""
    linhas = corpo.splitlines()
    blocos, atual = [], None
    for ln in linhas:
        if re.match(r"^\s*(#+\s*)?\**\s*quest[ãa]o\b", ln, re.I):
            if atual:
                blocos.append(atual)
            atual = [ln]
        elif atual is not None:
            if re.match(r"^\s*#{1,2}\s*[✅]?\s*acertei", ln, re.I):
                blocos.append(atual)
                atual = None
            else:
                atual.append(ln)
    if atual:
        blocos.append(atual)
    return blocos


def analisa_bloco(b):
    ok = mine = ""
    enun = []
    for ln in b[1:]:
        s = ln.strip()
        alt = re.match(r"^(?:[-*]\s*)?(?:\[[ x]\]\s*)?(?:❌\s*)?\**\(?[A-E]\)", re.sub(r"[=*❌ ]+", lambda m: m.group(0) if " " in m.group(0) else "", s)) or re.match(r"^[-*]\s*(\[[ x]\]\s*)?(Certo|Errado)\b", s)
        if "Gabarito Oficial" in s or re.search(r"==.+==", s):
            ok = limpa(re.sub(r"\((Sua Escolha|Gabarito Oficial)[^)]*\)|✅|❌|\[[ x]\]", "", s))
        if "Incorreta" in s or "Você marcou" in s or (s.startswith("**") and not re.search(r"==", s) and re.match(r"^\*\*\(?[A-E]\)", s)):
            mine = limpa(re.sub(r"\((Sua Escolha|Você marcou)[^)]*\)|\(\*\*Você marcou[^)]*\)|✅|❌|\[[ x]\]", "", s))
        if not alt and s and not s.startswith("**Alternativas") and not s.startswith("---"):
            enun.append(s)
    q = limpa(" ".join(enun).replace("Enunciado:", "").replace("Texto:", ""))
    return q, ok, mine


def ler():
    out = []
    if not PASTA.is_dir():
        return out
    for arq in sorted(PASTA.rglob("*.md")):
        txt = arq.read_text(encoding="utf-8", errors="ignore")
        fm, corpo = frontmatter(txt)
        d = disc_de(fm, arq)
        if not d:
            continue
        dia = re.search(r"(\d{4}-\d{2}-\d{2})", " ".join(fm.get("data", [])) or "")
        if not dia:
            m = re.search(r"(\d{2})-(\d{2})-(\d{4})", arq.name) or re.search(r"\[\[(\d{4})-(\d{2})-(\d{2})\]\]", corpo)
            dia = (f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m and len(m.group(1)) == 2 else f"{m.group(1)}-{m.group(2)}-{m.group(3)}") if m else None
        else:
            dia = dia.group(1)
        topico = limpa(", ".join(fm.get("tópico", []) or fm.get("topico", [])))
        itens = []
        # formato QConcursos / à mão: só a parte dos erros
        m = re.search(r"^#+\s*(?:❌\s*)?(errei|erros)\b.*$", corpo, re.I | re.M)
        if m:
            itens = [analisa_bloco(b) for b in blocos_questao(corpo[m.start():])]
        # formato lista Cebraspe: "## Questões:" com "7 - texto"
        qs = re.search(r"^#+\s*quest[õo]es:?\s*$(.*?)(^#|\Z)", corpo, re.I | re.M | re.S)
        if qs:
            for ln in qs.group(1).splitlines():
                mm = re.match(r"^\s*(\d+)\s*[-–.)]\s*(.+)", ln)
                if mm:
                    itens.append((limpa(mm.group(2)), "", ""))
        for i, (q, ok, mine) in enumerate(itens):
            if len(q) < 15:
                continue
            hid = hashlib.md5(f"{arq.name}|{i}|{q[:60]}".encode()).hexdigest()[:10]
            out.append({"id": "cof" + hid, "d": d, "t": (topico or q)[:90], "q": q[:600], "ok": ok[:300], "mine": mine[:300],
                        "dia": dia, "fonte": arq.stem})
    return out


if __name__ == "__main__":
    import collections
    import sys
    sys.stdout.reconfigure(encoding="utf-8")
    r = ler()
    print(len(r), collections.Counter(x["d"] for x in r))
    for x in r[:6] + r[-4:]:
        print("-", x["d"], "|", x["t"][:50], "|", x["q"][:90], "| OK:", x["ok"][:50], "| MINHA:", x["mine"][:40])
