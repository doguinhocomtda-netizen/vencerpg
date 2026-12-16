// Minijogos v2.4: abre o motor em cada modo x cenário, acerta/erra e confere o progresso.
// Opcional (para prints): defina `const CFG = {mode, scene, stop}` antes do corpo (ver run2 no scratchpad).
const w = ms => new Promise(r => setTimeout(r, ms)); const q = s => document.querySelector(s); const qa = s => [...document.querySelectorAll(s)];
for (let __i = 0; __i < 60 && document.querySelector('.vr-intro'); __i++) { const __b = ['[data-enter]','[data-skip]','[data-next]','[data-ok]','[data-quiz-skip]','[data-go]'].map(s => document.querySelector('.vr-intro ' + s)).find(Boolean) || document.querySelector('.vr-intro [data-tap]'); if (!__b) break; __b.click(); await new Promise(r => setTimeout(r, 250)); } await new Promise(r => setTimeout(r, 2000));
const VR = window.__vr; VR.closeAll();
const cfg = typeof CFG !== "undefined" ? CFG : null;
const out = { modes: {}, ui: {} };
const LINES = ["De tudo, ao meu amor serei atento", "Antes, e com tal zelo, e sempre, e tanto", "Que mesmo em face do maior encanto", "Dele se encante mais meu pensamento."];
const click = async (sel, ms = 60) => { const b = q(sel); if (!b) throw new Error("sem " + sel); b.click(); await w(ms); };
const cont = async () => { for (let i = 0; i < 60 && (!q('[data-cont]') || q('[data-cont]').disabled); i++) await w(100); await click('.vr-mini-play [data-cont]', 80); };
const waitUi = async (sel) => { for (let i = 0; i < 60 && !q(sel); i++) await w(100); return !!q(sel); };
async function solve(mode, line, wrong) {
  if (mode === "escrever") {
    await click('.vr-mini-play [data-go]'); const ta = q('.vr-mini-play [data-ty]'); ta.value = wrong ? "xyz" : line; ta.dispatchEvent(new Event("input")); await click('.vr-mini-play [data-chk]', 80);
  } else if (mode === "ordenar") {
    const ws = line.split(/\s+/).slice(0, 16);
    if (wrong) { const bad = qa('.vr-mini-chip').find(b => b.textContent !== ws[0]); if (bad) bad.click(); await w(30); const bad2 = qa('.vr-mini-chip').find(b => b.textContent !== ws[0]); if (bad2) bad2.click(); await w(30); }
    for (const x of ws) { const b = qa('.vr-mini-chip:not(.used)').find(b => b.textContent === x); if (!b) throw new Error("chip " + x); b.click(); await w(30); }
  } else if (mode === "lacunas") {
    for (let g = 0; g < 4 && !q('[data-cont]'); g++) {
      const ans = q('.vr-mini-gap.cur'); if (!ans) break; const right = ans.textContent;
      if (wrong) { const bad = qa('[data-o]').filter(b => b.textContent !== right && !b.disabled); bad[0].click(); bad[1].click(); await w(30); }
      qa('[data-o]').find(b => b.textContent === right).click(); await w(40);
    }
  } else if (mode === "iniciais") {
    await click('.vr-mini-play [data-go]'); const ws = line.split(/\s+/).slice(0, 16);
    const nrm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "")[0];
    if (wrong) for (let i = 0; i < 4; i++) { const bad = qa('.vr-mini-key').find(b => b.dataset.k !== nrm(ws[0])); if (bad) bad.click(); await w(20); }
    for (const x of ws) { qa('.vr-mini-key').find(b => b.dataset.k === nrm(x)).click(); await w(30); }
  } else if (mode === "sumir") {
    for (let i = 0; i < 4; i++) await click('[data-more]', 30); await click('[data-rev]', 30); await click(wrong ? '[data-no]' : '[data-yes]', 80);
  }
  await cont();
}
const MODES = cfg ? [cfg.mode] : ["escrever", "ordenar", "lacunas", "iniciais", "sumir"];
const SCENES = cfg ? [cfg.scene] : ["torre", "constelacao", "ponte", "jardim"];
const steps = [], dones = [];
for (const mode of MODES) {
  for (const scene of SCENES) {
    const key = mode + "/" + scene; steps.length = 0; let done = null;
    VR.Mini.play({ title: "Soneto de Fidelidade", items: LINES.map(text => ({ text })), mode, scene, onStep: (p, ok) => { steps.push([p, ok]); }, onDone: r => { done = r; return { msg: "ok" }; } });
    await w(300); await click('[data-start]', 400);
    const cv = q('.vr-mini-scene canvas'), r = q('.vr-mini-scene').getBoundingClientRect();
    out.modes[key] = { sceneW: Math.round(r.width), sceneH: Math.round(r.height), canvas: cv.width + "x" + cv.height };
    if (cfg && cfg.stop === 0) return Object.assign(out, { stopped: key });
    try {
    await solve(mode, LINES[0], false);                       // acerto -> pos 1
    if (cfg && cfg.stop === 1) { await w(900); return Object.assign(out, { stopped: key }); }
    await solve(mode, LINES[1], true);                        // erro -> pos 0 (ou acerto com <=1 erro)
    await solve(mode, LINES[0], false); await solve(mode, LINES[1], false); await solve(mode, LINES[2], false);
    if (cfg && cfg.stop === 3) { await w(900); return Object.assign(out, { stopped: key, steps: steps.slice() }); }
    await solve(mode, LINES[3], false);
    } catch (e) { return { fail: key, err: String(e), text: (q('.vr-mini-play') || {}).innerText, steps }; }
    await w(400);
    out.modes[key].steps = steps.map(s => s[0] + (s[1] ? "+" : "-")).join(" "); out.modes[key].done = !!done && done.hits;
    if (cfg && cfg.stop === 4) return Object.assign(out, { stopped: key });
    VR.closeAll(); await w(400);
  }
}
// Decorar usa o motor: poema real, andares e recitação
VR.closeAll();
const L = VR.ns("library", {}); L.poems = L.poems || [];
const p = { id: "ptest", title: "Teste curto", author: "", text: LINES.join("\n"), lines: LINES.slice(), floor: 0, best: 0, hint: true, done: 0, lastDone: "", recits: 0, created: Date.now(), last: 0, dojo: "" };
L.poems.push(p);
VR.openPanel("biblioteca", "decorar"); await w(400);
await click('[data-p="ptest"] [data-go]', 300);
out.ui.savedMode = q('[data-mode][aria-pressed="true"]').dataset.mode; // lembra a última escolha
await click('[data-mode="escrever"]'); await click('[data-scene="torre"]');
await click('[data-start]', 300);
for (let i = 0; i < 4; i++) await solve("escrever", LINES[i], false);
out.ui.floor = p.floor; out.ui.best = p.best;
out.ui.recite = await waitUi('[data-ty]');
const ta = q('.vr-mini-play [data-ty]'); ta.value = LINES.join("\n"); await click('.vr-mini-play [data-chk]', 500);
out.ui.done = p.done; out.ui.reciteOk = !!q('.vr-mini-end');
VR.closeAll(); await w(400);
// painel Minijogos
VR.S.cards.push({ id: "c1", q: "Capital do Brasil?", a: "Brasília", tag: "geo", due: 0, miss: 0 }, { id: "c2", q: "Capital de Alagoas?", a: "Maceió", tag: "geo", due: 0, miss: 0 });
VR.openPanel("minijogos"); await w(300);
out.ui.panelItems = qa('.vr-mini-src .vr-li').length;
await click('[data-t="geo"]', 300); await click('[data-start]', 400);
out.ui.cardQ = q('.vr-mini-q') && q('.vr-mini-q').textContent;
const xp0 = VR.S.hero.xp; out.ui.mini = VR.S.mini && { mode: VR.S.mini.mode, scene: VR.S.mini.scene };
VR.closeAll(); await w(400);
out.ui.hscroll = document.documentElement.scrollWidth <= window.innerWidth;
return out;
