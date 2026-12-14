"""Gera tests/fixtures/modern.apkg no formato atual do Anki (collection.anki21b, mídia zstd).
Uso: uv run --python 3.12 --with anki==26.11 tools/make_anki_fixtures.py"""
import os, tempfile, zlib, struct
from anki.collection import Collection, DeckIdLimit
from anki.import_export_pb2 import ExportAnkiPackageOptions

def png2x2():
    raw = b"".join(b"\x00" + bytes([0, 155, 58] * 2) for _ in range(2))
    def ch(t, d): return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", 2, 2, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")

root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
out = os.path.join(root, "tests", "fixtures", "modern.apkg")
tmp = tempfile.mkdtemp()
col = Collection(os.path.join(tmp, "c.anki2"))
did = col.decks.id("Teste::Sub")
basic, cloze = col.models.by_name("Basic"), col.models.by_name("Cloze")
def add(model, fields):
    n = col.new_note(model)
    for k, v in fields.items(): n[k] = v
    col.add_note(n, did)
add(basic, {"Front": "Capital de Alagoas?", "Back": "Maceió"})
add(basic, {"Front": "<b>Art. 9º</b> do CPM trata de?", "Back": "Crimes militares em tempo de paz"})
add(cloze, {"Text": "{{c1::Recife::capital}} e {{c2::Maceió}}", "Back Extra": ""})
col.media.write_data("bandeira.png", png2x2())
add(basic, {"Front": 'Bandeira? <img src="bandeira.png">', "Back": "Brasil"})
col.export_anki_package(out_path=out, options=ExportAnkiPackageOptions(with_scheduling=False, with_deck_configs=False, with_media=True, legacy=False), limit=DeckIdLimit(did))
col.close()
import zipfile; print(zipfile.ZipFile(out).namelist())
