document.querySelectorAll(".vr-intro").forEach(e => e.remove());
const sleep = ms => new Promise(r => setTimeout(r, ms));
const top = () => [...document.querySelectorAll(".vr-sheet-wrap")].pop();
const q = s => top().querySelector(s);
const out = {};
// Dezena pelo chip
VR.openPanel("numeros", "reflexo"); await sleep(300);
q('[data-g="latMode"] [data-v="varredura"]').click(); await sleep(100);
q('[data-g="latDec"] [data-v="3"]').click(); await sleep(100);
q("[data-n-start]").click(); await sleep(150);
out.dec = q(".vr-n-big").innerText.trim();
VR.closeAll();
// palácios à escolha na Arena e no Flash
const a = VR.Palace.add({ name: "Alfa", loci: ["A1", "A2", "A3"].map(n => ({ name: n })) });
const b = VR.Palace.add({ name: "Beta", loci: ["B1", "B2", "B3"].map(n => ({ name: n })) });
VR.PalaceTrain.use(a.id); VR.PalaceTrain.use(b.id);
VR.ns("arena2", {}).prefs = { numeros: { mode: "livre", n: 20, g: 2, pal: "" } };
VR.openPanel("arena2", "numeros"); await sleep(300);
out.arenaPals = top().querySelectorAll('[data-g="pal"] [data-v]').length;
VR.closeAll();
VR.openPanel("numeros", "flash"); await sleep(300);
out.flashPals = top().querySelectorAll('[data-g="flashPalId"] [data-v], [data-g="flashPal"] [data-v]').length;
VR.closeAll();
// tempo fora da tela não conta
VR.openPanel("arena2", "numeros"); await sleep(300);
q('[data-g="pal"] [data-v=""]').click(); await sleep(100);
q("[data-a-start]").click(); await sleep(100);
Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange"));
await sleep(2200);
Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange"));
await sleep(50); q("[data-a-next]").click(); await sleep(50);
const r = VR.ns("arena2", {}).run; out.t0 = r.times[0]; out.elapsed = r.elapsed;
return out;
