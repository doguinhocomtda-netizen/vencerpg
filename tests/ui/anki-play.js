const sleep = ms => new Promise(r => setTimeout(r, ms));
const f = document.getElementById("__f").files[0];
const p = VR.Anki.importFile(f); await sleep(2500);
document.querySelector(".vr-anki-imp [data-ok]").click(); await p; VR.closeAll();
const idx = VR.World.idx ?? 0;
await VR.Anki.loadNpcs(idx);
const npcs = [...VR.World.ents.values()].filter(e => e.t === "ankinpc");
const out = { idx, npcs: npcs.length };
// responder um personagem
VR.INTERACT.ankinpc(npcs[0]); await sleep(400);
document.querySelector(".vr-anki-npc [data-rev]").click(); document.querySelector('.vr-anki-npc [data-g="2"]').click(); await sleep(400);
out.afterNpc = [...VR.World.ents.values()].filter(e => e.t === "ankinpc").length;
out.npcStage = (await VR.AnkiStore.all("Teste::Sub")).find(c => c.ankiId === npcs[0].n.card.ankiId).stage;
VR.closeAll();
// chefe: 1 resposta, pausa, retoma
const answer = async g => { await sleep(250); document.querySelector(".vr-anki-boss [data-rev]").click(); document.querySelector(`.vr-anki-boss [data-g="${g}"]`).click(); await sleep(250); };
await VR.Anki.bossFight("Teste::Sub"); await sleep(300);
document.querySelector(".vr-anki-boss [data-all]").click();
await answer(2);
const firstQ = () => document.querySelector(".vr-anki-boss .vr-q").innerText;
const q2 = firstQ();
document.querySelector(".vr-anki-boss [data-pause]").click(); await sleep(300);
out.paused = JSON.parse(JSON.stringify(VR.Anki.st().fight)).pos;
await VR.Anki.bossFight("Teste::Sub", { resume: true }); await sleep(300);
out.resumeSame = firstQ() === q2;
await answer(0); // De novo → fim da fila
out.queueAfterAgain = VR.Anki.st().fight.ids.length;
for (let i = 0; i < 10 && VR.Anki.st().fight; i++) await answer(2);
out.won = !VR.Anki.st().fight && /derrotado/.test(document.querySelector(".vr-anki-boss").innerText);
return out;
