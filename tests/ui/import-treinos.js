document.querySelectorAll(".vr-intro").forEach(e => e.remove());
const out = {};
const N = VR.Nums.st(); N.codeStats["07"] = { hit: 1, err: 0, last: 5, s: [700] };
const bk = { codeStats: { "07": { hit: 2, err: 1, last: 1, s: [900, 1100] }, "1x": { hit: 9, s: [1] }, "08": { hit: "a", s: ["x", 1e9, 800] } }, flags: { "07": "x", "zz": 1 },
  locStats: { "Casa|Sala|Sofá": { n: 3, ok: 2, mid: 1, last: 1 }, "Outro|Sala|Mesa": { n: 1, ok: 1, mid: 0, last: 1 } },
  settings: { targetMs: 1800, restHours: 48 },
  palaces: [{ name: "Casa", loci: [{ name: "Sofá", room: "Sala" }] }] };
const src = VR.Import.fromJSON(bk, "teste");
out.parts = !!src && !!src.treinos;
VR.Import.apply(src, { palaces: true, treinos: true });
const c = VR.Nums.st().codeStats;
out.s07 = c["07"].s; out.hit07 = c["07"].hit; out.last07 = c["07"].last; out.bad = Object.keys(c).sort();
out.s08 = c["08"] && c["08"].s; out.flag = VR.Nums.st().flags["07"]; out.flagBad = "zz" in VR.Nums.st().flags;
out.target = VR.Nums.st().settings.targetMs;
const p = VR.Palace.list().find(x => x.name === "Casa");
out.force = p && VR.PalaceTrain.force(p, p.loci[0]) != null;
out.locKeys = Object.keys(VR.ns("palace", {}).locStats || {});
return out;
