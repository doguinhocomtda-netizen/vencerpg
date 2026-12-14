"""Ícone do Dojo da Memória v7 em pixel art (32x32), feito com a skill pixel-art-studio (MIT, Gamezxz).
Fundo em gradiente pontilhado (cores do Instagram) + espada sobre um livro aberto.
Rodar: python build.py  (gera icon-32/192/512.png nesta pasta)"""
import os, sys
sys.path.insert(0, os.path.expanduser("~/.claude/skills/pixel-art-studio/scripts"))
from pixelstudio import Sprite

HERE = os.path.dirname(os.path.abspath(__file__))
INK, WHITE, PAGE, PAGE2, STEEL, STEEL2, GOLD, GOLD2 = "#1a1c2c", "#ffffff", "#ffffff", "#cfd6e6", "#e6ecf5", "#94a3b8", "#ffcd75", "#ef7d57"
s = Sprite(32, 32)
# fundo: quadrado arredondado com gradiente pontilhado
s.gradient_dither(0, 0, 31, 31, ["#4f5bd5", "#962fbf", "#d62976", "#fa7e1e", "#feda75"], axis="v")
for x, y in [(0, 0), (1, 0), (0, 1), (31, 0), (30, 0), (31, 1), (0, 31), (1, 31), (0, 30), (31, 31), (30, 31), (31, 30)]:
    s.px(x, y, None)
# livro aberto (base): capa vermelha por baixo das páginas
s.polygon([(4, 22), (15, 24), (15, 29), (4, 27)], "#b13e53"); s.polygon([(16, 24), (27, 22), (27, 27), (16, 29)], "#b13e53")
s.polygon([(5, 21), (15, 23), (15, 27), (5, 25)], PAGE)
s.polygon([(16, 23), (26, 21), (26, 25), (16, 27)], PAGE)
for i in (0, 2):
    s.line(7, 22 + i, 13, 23 + i, PAGE2); s.line(18, 23 + i, 24, 22 + i, PAGE2)
s.line(15, 23, 15, 27, INK); s.line(16, 23, 16, 27, INK)
s.line(4, 21, 4, 25, INK); s.line(27, 21, 27, 25, INK)
s.line(4, 28, 15, 30, INK); s.line(16, 30, 27, 28, INK); s.line(3, 22, 3, 27, INK); s.line(28, 22, 28, 27, INK)
s.line(5, 20, 15, 22, INK); s.line(16, 22, 26, 20, INK)
# espada vertical (lâmina, guarda e punho)
s.rect(15, 4, 16, 17, STEEL); s.line(16, 5, 16, 17, STEEL2)
s.px(15, 3, STEEL); s.px(16, 3, STEEL2)
s.line(14, 4, 14, 17, INK); s.line(17, 4, 17, 17, INK); s.px(15, 2, INK); s.px(16, 2, INK)
s.line(12, 18, 19, 18, GOLD); s.px(19, 18, GOLD2)
s.line(12, 17, 19, 17, INK); s.line(12, 19, 19, 19, INK); s.px(11, 18, INK); s.px(20, 18, INK)
s.rect(15, 20, 16, 21, "#8b5a2b"); s.px(14, 20, INK); s.px(17, 20, INK)
# brilho
for x, y in [(6, 6), (25, 8), (24, 13)]:
    s.px(x, y, WHITE); s.px(x - 1, y, "#ffffff80"); s.px(x + 1, y, "#ffffff80"); s.px(x, y - 1, "#ffffff80"); s.px(x, y + 1, "#ffffff80")
s.preview(os.path.join(HERE, "preview.png"), scale=10)
s.save_png(os.path.join(HERE, "icon-32.png"))
for n, sc in ((192, 6), (512, 16)):
    s.save_png(os.path.join(HERE, f"icon-{n}.png"), scale=sc)
s.stats()
