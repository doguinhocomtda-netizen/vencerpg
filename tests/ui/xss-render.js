const box = document.createElement("div"); document.body.appendChild(box);
const evil = { html: true, q: '<details open ontoggle="window.__z=1"><summary>s</summary></details>oi<b>b</b>', a: '<svg onload="window.__w=1"></svg>fim' };
VR.recall(box, evil, { noFocus: true }); await new Promise(r => setTimeout(r, 600));
box.querySelector("[data-rev]").click(); await new Promise(r => setTimeout(r, 600));
return { z: window.__z || null, w: window.__w || null, bold: !!box.querySelector(".vr-q b") };
