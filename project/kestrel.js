// Kestrel demo: tabs and toggles. Markup contracts:
//  tabs:   <div data-tabs="grp"><button data-tab="a">  +  <div data-pane="grp:a">
//  toggle: <button data-toggle="#sel" data-class="on">  toggles class on target and aria-pressed on button
document.querySelectorAll("[data-tabs]").forEach(bar => {
  const grp = bar.dataset.tabs, btns = [...bar.querySelectorAll("[data-tab]")];
  const show = id => {
    btns.forEach(b => b.setAttribute("aria-selected", b.dataset.tab === id));
    document.querySelectorAll(`[data-pane^="${grp}:"]`).forEach(p => p.hidden = p.dataset.pane !== `${grp}:${id}`);
  };
  btns.forEach(b => b.addEventListener("click", () => show(b.dataset.tab)));
  if (btns[0]) show((btns.find(b => b.getAttribute("aria-selected") === "true") || btns[0]).dataset.tab);
});
document.querySelectorAll("[data-toggle]").forEach(b => b.addEventListener("click", () => {
  const on = document.querySelector(b.dataset.toggle).classList.toggle(b.dataset.class || "on");
  b.setAttribute("aria-pressed", on);
}));
