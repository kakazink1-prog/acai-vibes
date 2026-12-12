/* Monte seu açaí: formulário + prévia SVG viva + preço */
(function () {
  const { $, $$, money, esc, tween, toast } = AV.u;
  const B = AV.data.BUILDER;
  const NS = "http://www.w3.org/2000/svg";
  const XL = "http://www.w3.org/1999/xlink";

  const DEFAULT = { size: "500", base: "trad", fruits: ["morango", "banana"], extras: ["granola"], tops: [] };

  /* PRNG determinístico para posicionar granulados sempre do mesmo jeito */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) {
      if (k === "href") n.setAttributeNS(XL, "xlink:href", attrs[k]), n.setAttribute("href", attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  /* superfície da cúpula de açaí em x */
  const surf = (x) => 84 + 56 * Math.pow((x - 160) / 94, 2);

  const SLOT_GLASS = {
    morango: [114, 228, 46, -14], banana: [204, 254, 44, 8], kiwi: [118, 296, 46, 0],
    uva: [204, 318, 40, 6], manga: [160, 350, 38, -6],
  };
  const SLOT_TOP = {
    manga: [92, 116, 36, -12], morango: [124, 90, 46, -18], kiwi: [166, 72, 44, 8],
    banana: [206, 88, 44, 14], uva: [234, 116, 38, 10],
  };
  const FRUIT_SYMBOL = { morango: "f-strawberry", banana: "f-banana", kiwi: "f-kiwi", uva: "f-grape", manga: "f-mango" };
  const BAND_Y = { coco: 214, leite: 190, granola: 270, pacoca: 304, amendoim: 332, confete: 362, ovo: 384 };

  const SPR = {
    granola: { n: 18, make: (g, r, x, y) => el("ellipse", { cx: x, cy: y, rx: 5.6, ry: 3, fill: r() > 0.5 ? "#c98a3a" : "#e5ad5c", transform: `rotate(${(r() * 180) | 0} ${x} ${y})` }, g) },
    pacoca: { n: 15, make: (g, r, x, y) => el("rect", { x: x - 4, y: y - 2.5, width: 8.5, height: 5.2, rx: 1.2, fill: r() > 0.5 ? "#d9a35c" : "#b97b36", transform: `rotate(${(r() * 180) | 0} ${x} ${y})` }, g) },
    confete: { n: 22, make: (g, r, x, y) => el("circle", { cx: x, cy: y, r: 3, fill: ["#ff4f7b", "#ffc82e", "#41c9ff", "#7cf29a", "#fff"][(r() * 5) | 0] }, g) },
    ovo: { n: 20, make: (g, r, x, y) => el("rect", { x: x - 2.2, y: y - 2.2, width: 4.6, height: 4.6, rx: 0.8, fill: r() > 0.5 ? "#3a1f10" : "#6d3b1a", transform: `rotate(${(r() * 90) | 0} ${x} ${y})` }, g) },
    coco: { n: 18, make: (g, r, x, y) => el("ellipse", { cx: x, cy: y, rx: 6.5, ry: 1.7, fill: "#fffaf0", transform: `rotate(${(r() * 180) | 0} ${x} ${y})` }, g) },
    amendoim: { n: 11, make: (g, r, x, y) => { el("ellipse", { cx: x, cy: y, rx: 5.2, ry: 3.6, fill: "#d39b57", transform: `rotate(${(r() * 180) | 0} ${x} ${y})` }, g); el("ellipse", { cx: x - 1, cy: y - 1, rx: 1.4, ry: 0.8, fill: "#f0cc92" }, g); } },
  };

  let svg, root, items = {}, state;

  function buildSvg() {
    svg = $("#cupSvg");
    svg.innerHTML = "";
    const defs = el("defs", {}, svg);
    const cg = el("linearGradient", { id: "bAcai", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, class: "s1" }, cg); el("stop", { offset: 1, class: "s2" }, cg);
    const clip = el("clipPath", { id: "bClip" }, defs);
    el("path", { d: "M70 144 L250 144 L224 396 Q222 404 214 404 L106 404 Q98 404 96 396 Z" }, clip);
    const glassG = el("linearGradient", { id: "bGlass", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    el("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": ".22" }, glassG);
    el("stop", { offset: ".35", "stop-color": "#fff", "stop-opacity": ".04" }, glassG);
    el("stop", { offset: ".8", "stop-color": "#fff", "stop-opacity": ".02" }, glassG);
    el("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": ".14" }, glassG);

    el("ellipse", { cx: 160, cy: 436, rx: 112, ry: 14, fill: "#000", opacity: ".35", class: "cup__shadow" }, svg);

    root = el("g", { class: "cup__scale" }, svg);

    // colher dourada
    const spoon = el("g", { class: "cup__spoon" }, root);
    el("path", { d: "M236 150 L282 22", stroke: "#ffc82e", "stroke-width": 7, "stroke-linecap": "round", fill: "none" }, spoon);
    el("ellipse", { cx: 287, cy: 12, rx: 11, ry: 15, fill: "#ffc82e", transform: "rotate(22 287 12)" }, spoon);
    el("ellipse", { cx: 284, cy: 8, rx: 4, ry: 6, fill: "#fff", opacity: ".45", transform: "rotate(22 284 8)" }, spoon);

    // vidro (fundo)
    const CUP = "M64 140 L256 140 L228 398 Q226 410 214 410 L106 410 Q94 410 92 398 Z";
    el("path", { d: CUP, fill: "url(#bGlass)" }, root);

    // interior
    const inside = el("g", { "clip-path": "url(#bClip)" }, root);
    el("rect", { x: 60, y: 140, width: 200, height: 280, fill: "url(#bAcai)" }, inside);
    items.banana_base = el("g", { class: "it it--base" }, inside);
    const rb = rng(11);
    for (let i = 0; i < 16; i++) el("ellipse", { cx: 90 + rb() * 140, cy: 170 + rb() * 220, rx: 6 + rb() * 4, ry: 2.6, fill: "#e8c987", opacity: ".5", transform: `rotate(${(rb() * 60 - 30) | 0} 160 280)` }, items.banana_base);
    items.zero_base = el("g", { class: "it it--base" }, inside);
    const rz = rng(5);
    for (let i = 0; i < 26; i++) el("circle", { cx: 90 + rz() * 140, cy: 160 + rz() * 240, r: 1 + rz() * 1.4, fill: "#d8bfff", opacity: ".55" }, items.zero_base);

    // faixas/flecks em camadas dentro do vidro
    items.bands = {};
    B.extras.forEach((x) => {
      const g = el("g", { class: "it it--band", "data-k": x.id }, inside);
      const y = BAND_Y[x.id], r = rng(hash(x.id));
      if (x.id === "leite") {
        el("path", { d: `M60 ${y} q30 -10 60 0 t60 0 t60 0 V${y + 14} q-30 10 -60 0 t-60 0 t-60 0Z`, fill: "#fff6e4", opacity: ".95" }, g);
      } else {
        for (let i = 0; i < 24; i++) {
          const px = 98 + r() * 124, py = y - 7 + r() * 14;
          const hw = 0;
          SPR[x.id].make(g, r, px, py);
        }
      }
    });

    // frutas dentro do vidro
    items.glass = {};
    Object.keys(SLOT_GLASS).forEach((k) => {
      const [x, y, s, rot] = SLOT_GLASS[k];
      const g = el("g", { class: "it it--fruit", "data-k": k, style: `transform-origin:${x}px ${y}px` }, inside);
      el("use", { href: "#" + FRUIT_SYMBOL[k], x: x - s / 2, y: y - s / 2, width: s, height: s, transform: `rotate(${rot} ${x} ${y})` }, g);
    });

    // gotejados das coberturas dentro do vidro
    items.drips = {};
    B.toppings.forEach((t, ti) => {
      const g = el("g", { class: "it it--drip", "data-k": t.id }, inside);
      [[98 + ti * 6, 54], [152 + ti * 5, 30], [196 - ti * 4, 74], [226 - ti * 5, 40]].forEach(([x, len], i) => {
        const L = len + ti * 6;
        el("path", { d: `M${x} 142 v${L}`, stroke: t.color, "stroke-width": t.id === "nutella" || t.id === "chocolate" ? 8 : 6.5, "stroke-linecap": "round", fill: "none", pathLength: 1, style: `--dl:${i * 0.08}s` }, g);
      });
    });

    // brilho do vidro
    el("path", { d: "M82 160 L100 160 L118 392 L108 392Z", fill: "#fff", opacity: ".13" }, root);

    // cúpula de açaí
    el("path", { d: "M66 142 C68 100 116 82 160 82 C204 82 252 100 254 142 Z", fill: "url(#bAcai)" }, root);
    el("path", { d: "M92 112 C110 96 134 90 154 90", stroke: "#fff", "stroke-opacity": ".22", "stroke-width": 5, "stroke-linecap": "round", fill: "none" }, root);

    // frutas no topo
    items.top = {};
    Object.keys(SLOT_TOP).forEach((k) => {
      const [x, y, s, rot] = SLOT_TOP[k];
      const g = el("g", { class: "it it--fruit", "data-k": k, style: `transform-origin:${x}px ${y}px` }, root);
      el("use", { href: "#" + FRUIT_SYMBOL[k], x: x - s / 2, y: y - s / 2, width: s, height: s, transform: `rotate(${rot} ${x} ${y})` }, g);
    });

    // acompanhamentos sobre a cúpula
    B.extras.forEach((x) => {
      const g = el("g", { class: "it it--spr", "data-k": x.id, style: "transform-origin:160px 120px" }, root);
      const r = rng(hash(x.id) + 3);
      if (x.id === "leite") {
        el("path", { d: "M104 128 C108 104 136 96 160 98 C188 96 214 106 218 128 C196 136 130 136 104 128Z", fill: "#fff7e8" }, g);
        for (let i = 0; i < 26; i++) el("circle", { cx: 108 + r() * 108, cy: 100 + r() * 32, r: 0.8 + r() * 1.5, fill: "#fff", opacity: ".9" }, g);
      } else {
        for (let i = 0; i < SPR[x.id].n; i++) {
          const px = 96 + r() * 128;
          const py = surf(px) + 8 + r() * (138 - surf(px) - 14);
          SPR[x.id].make(g, r, px, py);
        }
      }
    });

    // fios das coberturas
    B.toppings.forEach((t, ti) => {
      const g = el("g", { class: "it it--drizzle", "data-k": t.id }, root);
      const o = ti * 5;
      el("path", {
        d: `M${84 + o} ${132 - ti * 2} C ${100 + o} ${96 + ti * 4}, ${116 + o} ${142 - ti * 3}, ${134 + o} ${104 + ti * 3} S ${170 - o} ${142 - ti * 2}, ${190 - o} ${106 + ti * 2} S ${224 - o} ${136 - ti * 3}, ${240 - o} ${120 + ti * 2}`,
        stroke: t.color, "stroke-width": t.id === "nutella" || t.id === "chocolate" ? 6.5 : 5, "stroke-linecap": "round", fill: "none", pathLength: 1,
      }, g);
    });

    // aro e contorno do copo
    el("ellipse", { cx: 160, cy: 141, rx: 96, ry: 12, fill: "none", stroke: "#fff", "stroke-opacity": ".5", "stroke-width": 2.5 }, root);
    el("path", { d: CUP, fill: "none", stroke: "#fff", "stroke-opacity": ".4", "stroke-width": 2.5, "stroke-linejoin": "round" }, root);

    // etiqueta do tamanho
    const pill = el("g", { class: "cup__pill" }, root);
    el("rect", { x: 128, y: 372, width: 64, height: 22, rx: 11, fill: "#ffc82e" }, pill);
    const t = el("text", { x: 160, y: 387.500, "text-anchor": "middle", "font-family": "Bricolage Grotesque, sans-serif", "font-weight": 800, "font-size": 13, fill: "#2c0f52", id: "cupLabel" }, pill);
    t.textContent = "500ml";
  }

  /* ---------------------------- formulário ----------------------------- */
  function chip(type, name, v, label, priceText, checked, extra) {
    const id = `b-${name}-${v}`;
    return `<div class="chip">
      <input type="${type}" id="${id}" name="${name}" value="${v}" ${checked ? "checked" : ""}>
      <label for="${id}"><span class="chip__t">${esc(label)}</span>${extra ? `<small>${esc(extra)}</small>` : ""}<span class="chip__p">${priceText}</span></label>
    </div>`;
  }
  const plus = (p) => (p ? "+ " + money(p) : "incluso");

  function renderForm() {
    $("#optSize").innerHTML = B.sizes.map((s) => chip("radio", "size", s.id, s.label, money(s.price), s.id === DEFAULT.size)).join("");
    $("#optBase").innerHTML = B.bases.map((s) => chip("radio", "base", s.id, s.label, plus(s.price), s.id === DEFAULT.base, s.note)).join("");
    $("#optFruits").innerHTML = B.fruits.map((s) => chip("checkbox", "fruits", s.id, s.label, plus(s.price), DEFAULT.fruits.includes(s.id))).join("");
    $("#optExtras").innerHTML = B.extras.map((s) => chip("checkbox", "extras", s.id, s.label, plus(s.price), DEFAULT.extras.includes(s.id))).join("");
    $("#optToppings").innerHTML = B.toppings.map((s) => chip("checkbox", "tops", s.id, s.label, plus(s.price), DEFAULT.tops.includes(s.id))).join("");
  }

  function read() {
    const f = $("#builderForm");
    const val = (n) => ($(`input[name=${n}]:checked`, f) || {}).value;
    const many = (n) => $$(`input[name=${n}]:checked`, f).map((i) => i.value);
    return { size: val("size"), base: val("base"), fruits: many("fruits"), extras: many("extras"), tops: many("tops") };
  }

  function calc(s) {
    const size = B.sizes.find((x) => x.id === s.size);
    const base = B.bases.find((x) => x.id === s.base);
    const pick = (list, ids) => ids.map((id) => list.find((x) => x.id === id)).filter(Boolean);
    const fr = pick(B.fruits, s.fruits), ex = pick(B.extras, s.extras), tp = pick(B.toppings, s.tops);
    const lines = [
      { k: "Tamanho", v: size.label, p: size.price },
      { k: "Base", v: base.label, p: base.price },
      ...fr.map((x) => ({ k: "Fruta", v: x.label, p: x.price })),
      ...ex.map((x) => ({ k: "Acompanhamento", v: x.label, p: x.price })),
      ...tp.map((x) => ({ k: "Cobertura", v: x.label, p: x.price })),
    ];
    return { size, base, fr, ex, tp, lines, total: lines.reduce((n, l) => n + l.p, 0) };
  }

  function paint(s, c) {
    // tamanho
    root.style.transform = `scale(${c.size.scale})`;
    $("#cupLabel").textContent = c.size.label.replace("1 litro", "1 L");
    // base
    svg.dataset.base = s.base;
    items.banana_base.classList.toggle("on", s.base === "banana");
    items.zero_base.classList.toggle("on", s.base === "zero");
    // itens
    $$(".it[data-k]", svg).forEach((n) => {
      const k = n.dataset.k;
      const cls = n.classList;
      let on = false;
      if (cls.contains("it--fruit")) on = s.fruits.includes(k);
      else if (cls.contains("it--band") || cls.contains("it--spr")) on = s.extras.includes(k);
      else on = s.tops.includes(k);
      if (on && !cls.contains("on")) { cls.add("on"); cls.remove("pop"); void n.getBoundingClientRect(); cls.add("pop"); }
      else if (!on) { cls.remove("on"); cls.remove("pop"); }
    });
    // resumo
    $("#summaryList").innerHTML = c.lines.map((l) => `<li><span><em>${l.k}</em>${esc(l.v)}</span><b>${money(l.p)}</b></li>`).join("");
    tween($("#buildPrice"), c.total, { format: money, duration: 500 });
    $("#buildBarPrice").textContent = money(c.total);
    // chips ativos para estilo
    $$("#builderForm .chip").forEach((ch) => ch.classList.toggle("on", $("input", ch).checked));
  }

  function update() {
    state = read();
    paint(state, calc(state));
  }

  function setState(s) {
    const f = $("#builderForm");
    $$("input", f).forEach((i) => {
      if (i.name === "size") i.checked = i.value === s.size;
      else if (i.name === "base") i.checked = i.value === s.base;
      else if (i.name === "fruits") i.checked = s.fruits.includes(i.value);
      else if (i.name === "extras") i.checked = s.extras.includes(i.value);
      else if (i.name === "tops") i.checked = s.tops.includes(i.value);
    });
    update();
  }

  const sample = (arr, n) => arr.slice().sort(() => Math.random() - 0.5).slice(0, n);

  function init() {
    renderForm();
    buildSvg();
    update();
    $("#builderForm").addEventListener("change", update);
    $("#builderForm").addEventListener("submit", (e) => e.preventDefault()); // sem handler inline (CSP)

    $("#buildReset").addEventListener("click", () => setState({ size: "500", base: "trad", fruits: [], extras: [], tops: [] }));
    $("#buildRandom").addEventListener("click", () => {
      setState({
        size: sample(B.sizes, 1)[0].id,
        base: sample(B.bases, 1)[0].id,
        fruits: sample(B.fruits, 2 + ((Math.random() * 2) | 0)).map((x) => x.id),
        extras: sample(B.extras, 2 + ((Math.random() * 2) | 0)).map((x) => x.id),
        tops: sample(B.toppings, 1 + ((Math.random() * 2) | 0)).map((x) => x.id),
      });
      toast("Combinação surpresa montada. Gostou?", "ok");
    });

    // barra fixa no mobile enquanto o montador está na tela
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => $("#buildBar").classList.toggle("show", es[0].isIntersecting), { threshold: 0.05 }).observe($("#monte"));
    }
    $("#buildBarAdd").addEventListener("click", () => $("#buildAdd").click());

    $("#buildAdd").addEventListener("click", (e) => {
      // só ids são enviados ao carrinho; preço e nomes são recalculados pelo catálogo (AV.pricing)
      AV.cart.add({ id: "build", build: { size: state.size, base: state.base, fruits: state.fruits, extras: state.extras, tops: state.tops } }, $("#cupSvg"));
      const b = e.currentTarget; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    });

    // estatísticas reais derivadas dos dados
    const combos = B.sizes.length * B.bases.length * Math.pow(2, B.fruits.length) * Math.pow(2, B.extras.length) * Math.pow(2, B.toppings.length);
    $("#statCombos").dataset.target = combos;
    $("#statItems").dataset.target = AV.data.PRODUCTS.length;
    $("#statSizes").dataset.target = B.sizes.length;
  }

  AV.builder = { init, calc: (s) => calc(s || state), read };
})();
