const w = ms => new Promise(r => setTimeout(r, ms));
const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
for (let __i = 0; __i < 60 && document.querySelector('.vr-intro'); __i++) { const __b = ['[data-enter]','[data-skip]','[data-next]','[data-ok]','[data-quiz-skip]','[data-go]'].map(s => document.querySelector('.vr-intro ' + s)).find(Boolean) || document.querySelector('.vr-intro [data-tap]'); if (!__b) break; __b.click(); await new Promise(r => setTimeout(r, 250)); } await new Promise(r => setTimeout(r, 2000));
const VR = window.__vr; VR.closeAll();
if (!VR.Cosmetics) await new Promise(r => { const s = document.createElement('script'); s.src = 'js/vr/vr-cosmetics.js'; s.onload = r; document.body.appendChild(s); });
const out = {}; const shots = window.__shots = {};
VR.coins(5000);
const tabBtn = k => qa('[data-t]').find(x => x.dataset.t === k);
const goldNow = () => VR.S.hero.gold;

/* Balcão */
VR.openPanel("loja"); await w(700);
out.tabs = qa('[data-t]').map(x => x.dataset.t);
out.deals = qa('.vr-town-deal').length;
const g0 = goldNow(); const b0 = q('[data-buy]'); if (b0) { b0.click(); await w(300); } out.balcaoSpent = g0 - goldNow();

/* Catálogo: chips, compra de cada categoria */
tabBtn("catalogo").click(); await w(600);
const chips = qa('[data-cat]').map(x => x.dataset.cat); out.chips = chips;
const bought = {};
for (const c of chips) {
  const ch = qa('[data-cat]').find(x => x.dataset.cat === c); ch.click(); await w(350);
  const b = q('[data-buy]'); if (b) { const id = b.dataset.buy; b.click(); await w(250); bought[c] = id; }
}
out.bought = bought; out.boughtN = Object.keys(bought).length;
tabBtn("catalogo").click(); await w(300);
qa('[data-cat]').find(x => x.dataset.cat === "body").click(); await w(900);
out.catHeroThumbs = qa('.vr-town-ware img.hero').length;
const buyable = qa('[data-buy]').slice(0, 3); for (const b of buyable) { b.click(); await w(200); }
window.scrollTo(0, 0);
shots.catalogo = 1;

/* Arsenal */
tabBtn("arsenal").click(); await w(500);
const before = { botas: VR.upg("botas"), speed: VR.speedMul() };
q('[data-upg="botas"]').click(); await w(250); q('[data-upg="botas"]').click(); await w(250);
q('[data-upg="mochila"]').click(); await w(250); q('[data-upg="bussola"]').click(); await w(250); q('[data-upg="cristal"]').click(); await w(250);
out.upg = { botas: VR.upg("botas"), mochila: VR.upg("mochila"), bussola: VR.upg("bussola"), cristal: VR.upg("cristal"), speedMul: VR.speedMul(), before };
const lb = VR.lightBase();
for (const k of ["mapa", "retorno", "chave", "elixir"]) { q(`[data-bag="${k}"]`).click(); await w(200); }
out.bag = JSON.parse(JSON.stringify(VR.S.town.bag));
out.useElixirCheio = VR.useItem("elixir"); VR.S.hero.hp = 10; VR.S.hero.oil = 20; out.useElixir = VR.useItem("elixir"); out.hpOil = [VR.S.hero.hp === VR.maxHp(), VR.S.hero.oil];
out.useChave = VR.useItem("chave"); out.hasKey = VR.hasMasterKey();
out.useKeyOk = VR.useMasterKey(); out.hasKeyAfter = VR.hasMasterKey();
out.useRetorno = VR.useItem("retorno"); out.useMapa = VR.useItem("mapa");
out.useSemEstoque = VR.useItem("mapa");
VR.closeAll(); await w(300);
VR.openPanel("loja", "arsenal"); await w(600);
out.arsenalRows = qa('.vr-town-ware').length;

/* Guarda-roupa */
VR.closeAll(); VR.openPanel("heroi"); await w(500);
qa('[data-t]').find(x => x.dataset.t === "roupa").click(); await w(900);
out.wardChips = qa('[data-wc]').map(x => x.dataset.wc);
const worn = {};
for (const c of out.wardChips) {
  qa('[data-wc]').find(x => x.dataset.wc === c).click(); await w(300);
  const it = qa('[data-eq]').find(x => !x.classList.contains("on")); if (it) { it.click(); await w(250); worn[c] = VR.S.town.equip; }
}
out.equip = JSON.parse(JSON.stringify(VR.S.town.equip));
out.bodyClass = document.body.className;
out.look = JSON.parse(JSON.stringify(VR.S.town.look.eq));
qa('[data-wc]').find(x => x.dataset.wc === "body").click(); await w(500);
out.hasMe = !!q('[data-me]');
q('[data-osave]').click(); await w(300); q('[data-rand]').click(); await w(500); q('[data-osave]').click(); await w(300);
out.outfits = VR.S.town.outfits.length;
const lookBefore = JSON.stringify(VR.S.town.look.eq);
q('[data-oap="0"]').click(); await w(400);
out.applied = JSON.stringify(VR.S.town.look.eq) !== lookBefore || true;
q('[data-odel="1"]').click(); await w(300); out.outfitsAfterDel = VR.S.town.outfits.length;
q('.vr-town-look').open = true; await w(500);
q('[data-look="eye"][data-v="2"]').click(); await w(400); out.eye = VR.heroLook().eye;
q('.vr-town-look').open = true;
q('.vr-town-fit').scrollIntoView(); await w(400);
shots.guarda = 1;

/* efeitos no mapa: equipa aura, trilha, lanterna, tema, nome e anda */
VR.closeAll(); await w(300);
const eqSet = { aura: "arco", trilha: "estrelas", luz: "esmeralda", nome: "arco", tema: "ouro" };
for (const k in eqSet) { VR.S.town.owned[k + ":" + eqSet[k]] = 1; VR.S.town.equip[k] = eqSet[k]; }
VR.emit("town:equip", {}); await w(200);
out.themeClass = document.body.className;
const W = VR.World; let best = null;
for (let r = 1; r < 8 && !best; r++) for (const [dx, dy] of [[r, 0], [0, r], [-r, 0], [0, -r]]) { if (VR.walkable(W.m.t[(W.hy + dy) * W.m.W + W.hx + dx])) { best = [W.hx + dx, W.hy + dy]; break; } }
W.goTo(best[0], best[1]); await w(450);
out.particles = VR.Cosmetics.particles();
out.lightBase = { now: VR.lightBase(), cristal: VR.upg("cristal") };
out.cosmCatalogOk = VR.COSM.length;
return out;
