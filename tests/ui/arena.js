document.querySelectorAll(".vr-intro").forEach(e => e.remove());
const sleep = ms => new Promise(r => setTimeout(r, ms));
const top = () => [...document.querySelectorAll(".vr-sheet-wrap")].pop();
const q = s => top().querySelector(s);
const out = {};
const A = VR.ns("arena2", {}); A.prefs = { nomes: { mode: "livre", n: 3 }, rostos: { mode: "livre", n: 3 }, numeros: { mode: "custom", n: 20, t: 5, g: 2, pal: "" } }; A.hist = []; A.run = null;
// nomes
VR.openPanel("arena2", "nomes"); await sleep(300);
q("[data-a-start]").click(); await sleep(150);
q("[data-a-next]").click(); await sleep(60); q("[data-a-next]").click(); await sleep(60);
q("[data-a-done]").click(); await sleep(150);
const items = VR.ns("arena2", {}).run.items;
const ins = top().querySelectorAll("[data-a-ans]"); out.inputs = ins.length;
ins.forEach(i => { const k = +i.dataset.aAns; if (k < 2) i.value = items[k].first + " " + items[k].last; });
q("[data-a-check]").click(); await sleep(200);
const h0 = VR.ns("arena2", {}).hist[0];
out.nomes = h0 && { ok: h0.ok, total: h0.total, times: h0.times.length };
out.resText = /67%/.test(q(".vr-sheet-b").innerText);
VR.closeAll();
// rostos
VR.openPanel("arena2", "rostos"); await sleep(300);
q("[data-a-start]").click(); await sleep(150);
q("[data-a-done]").click(); await sleep(1200);
out.faces = [...top().querySelectorAll("img[data-a-face]")].filter(i => i.src.startsWith("data:")).length;
q("[data-a-check]").click(); await sleep(150);
VR.closeAll();
// números custom + retomar
VR.openPanel("arena2", "numeros"); await sleep(300);
q("[data-a-start]").click(); await sleep(150);
for (let k = 0; k < 3; k++) { q("[data-a-next]").click(); await sleep(60); }
VR.closeAll(); await sleep(100);
const run = VR.ns("arena2", {}).run; out.savedPos = run && run.pos; out.savedTimes = run && run.times.slice(0, 3).every(t => t > 0);
VR.Arena2.resume(); await sleep(300);
out.resumedPos = q("[data-a-pos]") && q("[data-a-pos]").innerText;
VR.closeAll();
VR.openPanel("arena2"); await sleep(300);
out.resumeCard = !!q("[data-a-resume]") && !!q("[data-a-discard]");
VR.closeAll();
// retenção
VR.ns("arena2", {}).hist[0].at -= 2 * 86400000;
out.due = VR.Arena2.due().length;
VR.openPanel("arena2"); await sleep(300);
q("[data-a-discard]").click(); await sleep(200);
out.retBtn = !!q("[data-a-ret]");
q("[data-a-ret]").click(); await sleep(200);
out.retInputs = top().querySelectorAll("[data-a-ans]").length;
q("[data-a-check]").click(); await sleep(200);
out.dueAfter = VR.Arena2.due().length;
out.ret1 = !!VR.ns("arena2", {}).hist[0].ret[1];
out.histLen = VR.ns("arena2", {}).hist.length;
VR.closeAll(); VR.openPanel("arena"); await sleep(200); out.coliseu = !!q('[data-act="arena2"]');
return out;
