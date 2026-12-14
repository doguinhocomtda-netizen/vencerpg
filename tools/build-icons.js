// Gera vendor/lucide-lite.js só com os ícones usados pelo app.
// v7: cada nome é servido primeiro pelo pixelarticons (MIT, pixel art 24x24);
// se não houver equivalente, cai no Lucide (ISC).
const fs = require("fs"), path = require("path");
const root = process.argv[2] || path.join(__dirname, "..");
const mod = { exports: {} };
new Function("exports", "module", "define", "globalThis", fs.readFileSync(path.join(root, "tools/lucide.full.js"), "utf8"))(mod.exports, mod, undefined, {});
const L = mod.exports;
const PXDIR = path.join(root, "tools/pixelarticons");
const PXMAP = {
  "sun-moon": "moon", "layout-grid": "grid-2x2-2", swords: "sword", timer: "clock", wrench: "tools", "list-ordered": "bulletlist",
  "monitor-down": "monitor", "folder-open": "folder", "rotate-ccw": "undo", flame: "fire", "trash-2": "trash", "list-plus": "plus-box",
  "check-circle-2": "checkbox-on", "file-plus-2": "file", "file-up": "files", award: "trophy", "fast-forward": "forward",
  "shield-alert": "shield", "check-check": "check-double", "refresh-cw": "reload", "heart-crack": "heart", layers: "grid-2x3",
  "skip-forward": "forward", brain: "lightbulb", footprints: "human", headphones: "headphone", ban: "cancel", "shield-check": "shield",
  handshake: "users", "undo-2": "undo", "pause-circle": "pause", "bookmark-plus": "bookmark", "book-open-check": "book-open",
  "pen-tool": "pencil", "graduation-cap": "notebook", dumbbell: "human-arms-up", house: "home", "heart-pulse": "heart",
  "flask-conical": "potion", "gamepad-2": "gamepad", pizza: "coffee", "book-marked": "bookmark", "layout-list": "bulletlist",
  "scan-face": "user", "scroll-text": "script", settings: "settings-cog", rocket: "zap", medal: "trophy", "calendar-check": "calendar-weeks",
  "calendar-heart": "calendar-text", ghost: "robot-face-sad", "package-open": "package", "ice-cream-cone": "coffee", plane: "send",
  crosshair: "target", bolt: "zap", "list-checks": "checkbox", "square-plus": "plus-box", "message-circle": "message", "user-round": "user"
};
const src = ["index.html", ...fs.readdirSync(path.join(root, "js")).filter(f => /^v\d+-/.test(f)).map(f => "js/" + f)]
  .map(f => fs.readFileSync(path.join(root, f), "utf8")).join("\n");
const names = new Set();
for (const m of src.matchAll(/data-lucide="([a-z0-9-]+)"/g)) names.add(m[1]);
for (const m of src.matchAll(/data-lucide="\$\{[^}]*\}"/g)) for (const q of m[0].matchAll(/"([a-z0-9-]+)"/g)) names.add(q[1]);
for (const m of src.matchAll(/icon: "([a-z0-9-]+)"/g)) names.add(m[1]);
for (const m of src.matchAll(/lucide-names:([a-z0-9\- ]+)/g)) m[1].trim().split(/\s+/).forEach(n => names.add(n));
const pascal = n => n.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const icons = {}, px = {}, missing = [];
for (const n of names) {
  const pf = path.join(PXDIR, (PXMAP[n] || n) + ".svg");
  if (fs.existsSync(pf)) { px[n] = [...fs.readFileSync(pf, "utf8").matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(" "); continue; }
  const node = L.icons[pascal(n)] || L[pascal(n)];
  node ? (icons[n] = node[0] === "svg" ? node[2] : node) : missing.push(n);
}
const out = `/* ícones do Dojo: pixelarticons (MIT, Gerrit Halfmann) + lucide v0.460.0 (ISC) como reserva — ${Object.keys(px).length} pixel + ${Object.keys(icons).length} lucide */
(function(){var I=${JSON.stringify(icons)},P=${JSON.stringify(px)};
var NS="http://www.w3.org/2000/svg",D={xmlns:NS,width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};
function mk(t,a,c){var e=document.createElementNS(NS,t);for(var k in a)e.setAttribute(k,String(a[k]));(c||[]).forEach(function(x){e.appendChild(mk(x[0],x[1],x[2]))});return e}
function createIcons(o){o=o||{};var na=o.nameAttr||"data-lucide",ex=(o.attrs&&o.attrs.class)||"";
document.querySelectorAll("["+na+"]").forEach(function(el){var n=el.getAttribute(na),node=I[n],pd=P[n];if(!node&&!pd)return;
var at={};if(pd){at={xmlns:NS,width:24,height:24,viewBox:"0 0 24 24",fill:"currentColor","shape-rendering":"crispEdges"}}else{for(var k in D)at[k]=D[k]}
for(var i=0;i<el.attributes.length;i++){var a=el.attributes[i];if(a.name!==na)at[a.name]=a.value}
at["class"]=["lucide","lucide-"+n,pd?"px-ic":"",ex,el.getAttribute("class")||""].join(" ").replace(/\\s+/g," ").trim();
var svg=pd?mk("svg",at,[["path",{d:pd}]]):mk("svg",at,node);el.parentNode&&el.parentNode.replaceChild(svg,el)})}
window.lucide={createIcons:createIcons,icons:I,px:P}})();
`;
fs.writeFileSync(path.join(root, "vendor/lucide-lite.js"), out);
console.log("pixel:", Object.keys(px).length, "lucide:", Object.keys(icons).length, "faltando:", missing, "bytes:", out.length);
