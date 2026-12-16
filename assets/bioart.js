/* Biotech line art (helix, vial, eye, OCT, molecule, people, pill) drifting in 3D.
   Same drawings as the market search film. bioart(el, list) fills el with them. */
(() => {
function helix() {
  let a = "", b = "", r = "";
  for (let y = 0; y <= 100; y += 2) {
    const s = 20 * Math.sin(y / 100 * Math.PI * 4);
    a += (y ? "L" : "M") + (50 + s).toFixed(1) + " " + y; b += (y ? "L" : "M") + (50 - s).toFixed(1) + " " + y;
  }
  for (let y = 4; y < 100; y += 6) { const s = 20 * Math.sin(y / 100 * Math.PI * 4); r += `M${(50 + s).toFixed(1)} ${y}L${(50 - s).toFixed(1)} ${y}`; }
  return `<path class="hx" d="${a}"/><path class="hx" d="${b}"/><path class="rg" d="${r}"/>`;
}
function hexes() {
  const hx = (cx, cy) => "M" + [0, 1, 2, 3, 4, 5].map(k => { const t = Math.PI / 6 + k * Math.PI / 3; return `${(cx + 15 * Math.cos(t)).toFixed(1)} ${(cy + 15 * Math.sin(t)).toFixed(1)}`; }).join("L") + "Z";
  return `<path d="${hx(38, 50)}"/><path d="${hx(64, 50)}"/><path d="M38 35V20M64 65v15M77 42.5l13-7.5M25 57.5l-13 7.5"/>` +
    `<circle class="dot" cx="38" cy="18" r="2.4"/><circle class="dot" cx="64" cy="82" r="2.4"/><circle cx="92" cy="34" r="3"/><circle cx="10" cy="66" r="3"/><path class="rg" d="M33 41l-5 9 5 9M69 41l5 9-5 9"/>`;
}
const OCT = [0, 1, 2, 3, 4].map(i => { const y = 30 + i * 9, d = 14 - i * 2.4; return `<path${i % 2 ? ' class="rg"' : ""} d="M4 ${y}C28 ${y} 36 ${y} 44 ${y + d}C50 ${y + d * 1.25} 56 ${y + d} 60 ${y + d * .4}C66 ${y} 76 ${y} 96 ${y}"/>`; }).join("");
const ART = {
  helix: helix(),
  vial: '<path d="M30 10h16M33 10v62a5 5 0 0 0 10 0V10M56 18h16M59 18v54a5 5 0 0 0 10 0V18M22 58h56"/><path class="rg" d="M33 44h10M59 50h10"/><circle cx="38" cy="58" r="1.8"/><circle cx="64" cy="62" r="1.3"/><circle cx="38" cy="66" r="1"/>',
  eye: '<path d="M6 50Q50 14 94 50Q50 86 6 50Z"/><circle cx="50" cy="50" r="17"/><circle cx="50" cy="50" r="7"/><circle class="dot" cx="55" cy="45" r="2.2"/><path class="rg" d="M50 33v-6M38 36l-3-5M62 36l3-5"/>',
  oct: OCT,
  mol: hexes(),
  ppl: '<circle cx="31" cy="40" r="7"/><circle cx="69" cy="40" r="7"/><circle cx="50" cy="33" r="9"/><path d="M18 72c0-12 6-19 13-19 4 0 7 2 9 5M82 72c0-12-6-19-13-19-4 0-7 2-9 5M34 78c0-15 7-23 16-23s16 8 16 23"/>',
  pill: '<g transform="rotate(-35 50 50)"><rect x="18" y="38" width="64" height="24" rx="12"/><path d="M50 38v24"/><path class="rg" d="M26 46h14"/></g>',
};
window.bioart = (el, list) => {
  el.innerHTML = list.map(([k, x, y, s, o, ring, t, rx, rz], i) =>
    `<span class="bgm${t ? "" : " still"}" style="--x:${x}%;--y:${y}%;--s:${s}px;--o:${o};--t:${t}s;--rx:${rx}deg;--rz:${rz}deg;--d:${38 + (i * 7) % 24}s;--dl:-${i * 4}s"><span class="tilt">${ring ? '<i class="ring"></i>' : ""}<svg viewBox="0 0 100 100" aria-hidden="true">${ART[k]}</svg></span></span>`).join("");
};
})();
