const box = document.createElement("div"); document.body.appendChild(box);
const card = VR.Cards.add({ q: "Capital de Alagoas?", a: "Maceió", tag: "Teste" });
const p = VR.recall(box, card, { noFocus: true });
box.querySelector("[data-rev]").click();
const labels = [...box.querySelectorAll("[data-g]")].map(b => b.querySelector("b").textContent);
box.querySelector('[data-g="3"]').click();
const r = await p; VR.Cards.grade(card, r.easy ? 3 : r.g);
box.scrollIntoView();
return { labels, r: { g: r.g, easy: r.easy }, stage: card.stage };
