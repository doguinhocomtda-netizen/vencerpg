const inp = document.getElementById("__f");
const res = [];
for (const f of inp.files) {
  const p = VR.Anki.importFile(f);
  await new Promise(r => setTimeout(r, 2500));
  const ok = document.querySelector(".vr-anki-imp [data-ok]");
  if (!ok) { res.push({ f: f.name, err: document.querySelector(".vr-sheet-b") && document.querySelector(".vr-sheet-b").innerText }); continue; }
  ok.click();
  const out = await p; res.push({ f: f.name, out });
  VR.closeAll();
}
const again = VR.Anki.importFile(inp.files[0]); await new Promise(r => setTimeout(r, 1500));
document.querySelector(".vr-anki-imp [data-ok]").click(); res.push({ again: await again }); VR.closeAll();
VR.openPanel("biblioteca", "baralhos"); await new Promise(r => setTimeout(r, 800));
res.push({ pane: document.querySelector("[data-pane]").innerText.slice(0, 400) });
return res;
