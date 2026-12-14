const sleep = ms => new Promise(r => setTimeout(r, ms));
document.querySelectorAll(".vr-intro").forEach(e => e.remove());
const out = {};
const look = VR.heroLook();
const a = await VR.lookThumb(Object.assign({}, look, { eq: { head: "quepe_pm" } }), "head");
const b = await VR.lookThumb(Object.assign({}, look, { eq: { head: "capacete_bombeiro" } }), "head");
const c = await VR.lookThumb(Object.assign({}, look, { eq: { head: "capelo" } }), "head");
out.thumbsDiffer = a.length > 100 && a !== b && b !== c && a !== c;
VR.S.hero.gold = 5000; VR.save();
VR.openPanel("loja"); await sleep(800);
out.shopHeroThumbs = document.querySelectorAll(".vr-town-ware img.hero").length;
const before = JSON.stringify(VR.heroLook());
const pv = document.querySelector("[data-prev]"); out.hasPrev = !!pv;
if (pv) { pv.click(); await sleep(600);
  out.prevImgs = [...document.querySelectorAll(".vr-town-prev img")].filter(i => i.src.startsWith("data:")).length;
  out.lookUnchanged = JSON.stringify(VR.heroLook()) === before;
  const buy = document.querySelector("[data-pbuy]"); if (buy) { buy.click(); await sleep(300); }
  const w = document.querySelector("[data-pw]"); out.canWear = !!w; if (w) { w.click(); await sleep(300); }
  out.lookChanged = JSON.stringify(VR.heroLook()) !== before;
}
VR.closeAll();
VR.openPanel("heroi"); await sleep(400);
[...document.querySelectorAll("[data-t]")].find(x => x.dataset.t === "roupa").click(); await sleep(900);
out.wardHero = document.querySelectorAll(".vr-town-ward img.hero").length;
document.querySelector(".vr-town-look").open = true; await sleep(700);
out.editorPics = [...document.querySelectorAll(".vr-town-lopt img")].filter(i => i.src.startsWith("data:")).length;
out.swatches = document.querySelectorAll(".vr-town-sw").length;
out.selects = document.querySelectorAll(".vr-town-look select").length;
document.querySelector('[data-look="hair"][data-v="moicano"]').click(); await sleep(400);
out.hairSet = VR.heroLook().hair;
document.querySelector(".vr-town-look").open = true;
document.querySelector(".vr-town-look").scrollIntoView(); document.querySelector(".vr-town-ward").scrollIntoView();
await sleep(500);
return out;
