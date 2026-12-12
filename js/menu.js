/* Cardápio: filtros, cards, mais vendidos, avaliações */
(function () {
  const { $, $$, money, reduced, esc, tween } = AV.u;
  const { CATEGORIES, PRODUCTS, REVIEWS } = AV.data;
  let current = "todos";

  const cropStyle = (c) => {
    c = c || {};
    return `transform:scale(${c.s || 1});transform-origin:${c.x == null ? 50 : c.x}% ${c.y == null ? 50 : c.y}%;${c.f ? "filter:" + c.f + ";" : ""}`;
  };
  const tagClass = (t) => (t === "Mais vendido" ? "hot" : t === "Novidade" ? "new" : "fav");

  function img(p, w, sizes) {
    return `<img src="assets/img/${p.img}-560.jpg" srcset="assets/img/${p.img}-560.jpg 560w, assets/img/${p.img}-1024.jpg 1024w" sizes="${sizes}" width="560" height="560" alt="${esc(p.name)}: ${esc(p.desc.split(".")[0])}" loading="lazy" decoding="async" style="${cropStyle(p.crop)}">`;
  }

  function card(p, i) {
    const note = p.size ? `<span class="card__size">${p.size === "1" ? "1 litro" : p.size + " ml"}</span>` : "";
    const serves = p.serves ? `<span class="card__serves">${esc(p.serves)}</span>` : "";
    return `<article class="card" data-id="${p.id}" style="--i:${i}">
      <div class="card__media">
        ${img(p, 560, "(max-width: 600px) 90vw, (max-width: 1100px) 45vw, 28vw")}
        ${p.tag ? `<span class="tag tag--${tagClass(p.tag)}">${p.tag}</span>` : ""}
        ${note}
        <span class="card__gloss" aria-hidden="true"></span>
      </div>
      <div class="card__body">
        <h3>${esc(p.name)}</h3>
        ${serves}
        <p>${esc(p.desc)}</p>
      </div>
      <div class="card__foot">
        <span class="price"><small>R$</small>${money(p.price).replace(/^R\$\s?/, "")}</span>
        <button class="add" type="button" data-add="${p.id}" aria-label="Adicionar ${esc(p.name)} ao carrinho"><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg><span>Adicionar</span></button>
      </div>
    </article>`;
  }

  function renderGrid(animate) {
    const list = current === "todos" ? PRODUCTS : PRODUCTS.filter((p) => p.cat === current);
    const grid = $("#menuGrid");
    grid.innerHTML = list.map(card).join("");
    $("#menuGrid").setAttribute("aria-label", "Itens da categoria " + CATEGORIES.find((c) => c.id === current).label);
    tween($("#menuCount"), list.length, { duration: 400 });
    if (animate && !reduced()) {
      grid.classList.remove("enter");
      void grid.offsetWidth;
      grid.classList.add("enter");
    }
  }

  function moveInk() {
    const tabs = $("#tabs");
    const on = $(".tab[aria-selected=true]", tabs);
    const ink = $(".tabs__ink", tabs);
    if (!on || !ink) return;
    ink.style.width = on.offsetWidth + "px";
    ink.style.transform = `translateX(${on.offsetLeft}px)`;
    const wrapLeft = tabs.scrollLeft, w = tabs.clientWidth;
    if (on.offsetLeft < wrapLeft || on.offsetLeft + on.offsetWidth > wrapLeft + w)
      tabs.scrollTo({ left: on.offsetLeft - 24, behavior: reduced() ? "auto" : "smooth" });
  }

  function setFilter(id, opts) {
    opts = opts || {};
    if (!CATEGORIES.some((c) => c.id === id)) id = "todos";
    const changed = id !== current;
    current = id;
    $$(".tab").forEach((t) => {
      const on = t.dataset.cat === id;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
    });
    moveInk();
    if (!changed && !opts.force) return;
    const grid = $("#menuGrid");
    if (opts.instant || reduced()) { renderGrid(false); return; }
    grid.classList.add("leaving");
    setTimeout(() => { grid.classList.remove("leaving"); renderGrid(true); }, 170);
  }

  function renderTabs() {
    const tabs = $("#tabs");
    tabs.innerHTML = CATEGORIES.map((c) => {
      const n = c.id === "todos" ? PRODUCTS.length : PRODUCTS.filter((p) => p.cat === c.id).length;
      return `<button class="tab" role="tab" type="button" data-cat="${c.id}" aria-selected="${c.id === current}" tabindex="${c.id === current ? 0 : -1}">${c.label}<sup>${n}</sup></button>`;
    }).join("") + '<span class="tabs__ink" aria-hidden="true"></span>';
    tabs.addEventListener("click", (e) => { const t = e.target.closest(".tab"); if (t) setFilter(t.dataset.cat); });
    tabs.addEventListener("keydown", (e) => {
      const all = $$(".tab", tabs); const i = all.indexOf(document.activeElement);
      if (i < 0) return;
      let n = null;
      if (e.key === "ArrowRight") n = all[(i + 1) % all.length];
      if (e.key === "ArrowLeft") n = all[(i - 1 + all.length) % all.length];
      if (e.key === "Home") n = all[0];
      if (e.key === "End") n = all[all.length - 1];
      if (n) { e.preventDefault(); n.focus(); setFilter(n.dataset.cat); }
    });
    window.addEventListener("resize", moveInk);
  }

  function renderBest() {
    const picks = [
      { id: "esp-nutella", rank: 1, lead: true },
      { id: "esp-ninho", rank: 2 },
      { id: "barca-m", rank: 3 },
    ];
    $("#bestGrid").innerHTML = picks.map((k) => {
      const p = PRODUCTS.find((x) => x.id === k.id);
      return `<article class="big${k.lead ? " big--lead" : ""}" data-reveal data-id="${p.id}">
        <div class="big__media">
          ${img(p, 1024, k.lead ? "(max-width: 900px) 100vw, 50vw" : "(max-width: 900px) 100vw, 30vw")}
          <span class="big__rank" aria-label="Posição ${k.rank} entre os mais vendidos">${k.rank}</span>
          <span class="tag tag--hot">Mais vendido</span>
        </div>
        <div class="big__body">
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.desc)}</p>
          <div class="big__foot">
            <span class="price"><small>R$</small>${money(p.price).replace(/^R\$\s?/, "")}</span>
            <button class="btn btn--gold" type="button" data-add="${p.id}"><span>QUERO EXPERIMENTAR</span><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg></button>
          </div>
        </div>
      </article>`;
    }).join("");
  }

  function renderReviews() {
    const star = '<svg><use href="#i-star"/></svg>';
    $("#revGrid").innerHTML = REVIEWS.map((r, i) => `
      <figure class="rcard" data-reveal style="--h:${r.hue};--i:${i}">
        <div class="rcard__top">
          <span class="avatar" aria-hidden="true">${r.ini}</span>
          <div><figcaption>${esc(r.name)}</figcaption><small>${esc(r.role)}</small></div>
        </div>
        <span class="stars stars--sm" role="img" aria-label="${r.stars} de 5 estrelas">${star.repeat(r.stars)}${'<svg class="off"><use href="#i-star"/></svg>'.repeat(5 - r.stars)}</span>
        <blockquote>${esc(r.text)}</blockquote>
        <span class="rcard__demo">avaliação demonstrativa</span>
      </figure>`).join("");
  }

  function init() {
    // foto que falhar ao carregar vira um bloco neutro (sem handler inline: a CSP bloqueia)
    document.addEventListener("error", (e) => {
      if (e.target && e.target.tagName === "IMG") { const m = e.target.closest(".card__media, .big__media"); if (m) m.classList.add("broken"); }
    }, true);
    renderTabs();
    renderGrid(false);
    renderBest();
    renderReviews();
    requestAnimationFrame(moveInk);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);

    // adicionar ao carrinho (cards + mais vendidos)
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-add]");
      if (!b) return;
      const p = PRODUCTS.find((x) => x.id === b.dataset.add);
      if (!p) return;
      const media = b.closest(".card, .big");
      AV.cart.add({ id: p.id }, media ? $("img", media) : b);
      b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    });

    // links que aplicam filtro
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-filter]");
      if (!a) return;
      setFilter(a.dataset.filter, { force: true });
      AV.fx && AV.fx.closeMenu && AV.fx.closeMenu();
    });

    // filtro via hash (#cardapio?cat=barca não necessário; suporta ?cat=)
    const q = new URLSearchParams(location.search).get("cat");
    if (q) setFilter(q, { instant: true, force: true });
  }

  AV.menu = { init, setFilter };
})();
