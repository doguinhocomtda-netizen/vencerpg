// Copia os arquivos do jogo para www/ (pasta que o Capacitor empacota no app iOS).
import { cpSync, rmSync, mkdirSync, existsSync } from "node:fs";
const out = "www";
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const f of ["index.html", "dojo.html", "manifest.json", "sw.js", "css", "js", "vendor", "assets"])
  if (existsSync(f)) cpSync(f, `${out}/${f}`, { recursive: true });
console.log("www/ pronto");
