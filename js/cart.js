/* ==========================================================================
   Carrinho, checkout e envio pelo WhatsApp.

   Segurança (lado do navegador):
   - O localStorage guarda SÓ { id, qty, build }. Preço, nome e adicionais são
     recalculados do catálogo (AV.pricing) a cada leitura; adulterar o storage
     não muda o valor mostrado nem a mensagem gerada.
   - Todo dado do usuário entra no DOM por textContent / esc(); nunca como HTML.
   - Todo preço aqui é PRÉVIA. Com API_BASE configurado, o servidor recalcula
     o pedido e devolve a mensagem oficial (ver server/server.js).
   ========================================================================== */
(function () {
  const { $, $$, money, reduced, esc, tween, toast, store } = AV.u;
  const P = AV.pricing;
  const KEY = "acaivibes.cart.v2";
  const FORM_KEY = "acaivibes.form.v2";
  const brl = (cents) => money(cents / 100);

  let lines = P.sanitizeCart(store.get(KEY, []));
  let lastFocus = null;
  let busy = false;

  const persist = () => store.set(KEY, P.toStorage(lines));
  const count = () => lines.reduce((n, i) => n + i.qty, 0);
  const mode = () => (($("input[name=mode]:checked") || {}).value === "delivery" ? "delivery" : "retirada");

  /* ---------------------------- API pública ---------------------------- */
  function add(raw, source) {
    const l = P.priceLine({ id: raw.id, qty: 1, build: raw.build }, true);
    if (!l) { toast("Não foi possível adicionar este item.", "warn"); return; }
    const found = lines.find((i) => i.key === l.key);
    if (found) {
      if (found.qty >= P.LIMITS.qty) { toast(`Limite de ${P.LIMITS.qty} unidades por item.`, "warn"); return; }
      found.qty += 1;
    } else {
      if (lines.length >= P.LIMITS.lines) { toast("Carrinho cheio. Finalize este pedido primeiro.", "warn"); return; }
      lines.push(l);
    }
    persist();
    render(l.key);
    bump();
    fly(source, l);
    toast(l.name + " foi para o carrinho", "ok");
  }

  function setQty(key, qty) {
    const it = lines.find((i) => i.key === key);
    if (!it) return;
    if (qty < 1) return remove(key);
    it.qty = Math.min(P.LIMITS.qty, qty);
    persist();
    render();
  }

  function remove(key) {
    const el = $(`.line[data-key="${CSS.escape(key)}"]`);
    const done = () => { lines = lines.filter((i) => i.key !== key); persist(); render(); };
    if (el && !reduced()) { el.classList.add("out"); setTimeout(done, 260); } else done();
  }

  function clear(silent) {
    lines = [];
    persist();
    render();
    if (!silent) toast("Carrinho esvaziado.", "ok");
  }

  /* ------------------------------ render ------------------------------- */
  function cropStyle(c) {
    c = c || {};
    return `transform:scale(${Number(c.s) || 1});transform-origin:${Number(c.x == null ? 50 : c.x)}% ${Number(c.y == null ? 50 : c.y)}%;${c.f ? "filter:" + c.f : ""}`;
  }

  function render(flashKey) {
    const n = count();
    const countEl = $("#cartCount");
    tween(countEl, n, { duration: 350 });
    countEl.classList.toggle("has", n > 0);
    $("#cartBtn").setAttribute("aria-label", `Abrir carrinho, ${n} ${n === 1 ? "item" : "itens"}`);

    $("#cartEmpty").hidden = lines.length > 0;
    $("#cartFoot").hidden = lines.length === 0;

    $("#cartLines").innerHTML = lines.map((i) => `
      <li class="line${i.key === flashKey ? " line--new" : ""}" data-key="${esc(i.key)}">
        <div class="line__img"><img src="assets/img/${esc(i.img)}-560.jpg" alt="" style="${esc(cropStyle(i.crop))}" width="72" height="72"></div>
        <div class="line__body">
          <h3>${esc(i.name)}</h3>
          ${i.opts.length ? `<ul class="line__opts">${i.opts.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>` : ""}
          <p class="line__unit">${brl(i.unit)} cada</p>
          <div class="qty" role="group" aria-label="Quantidade de ${esc(i.name)}">
            <button type="button" data-act="dec" aria-label="Diminuir quantidade"><svg class="ico" aria-hidden="true"><use href="#i-minus"/></svg></button>
            <output aria-live="polite">${i.qty}</output>
            <button type="button" data-act="inc" aria-label="Aumentar quantidade"${i.qty >= P.LIMITS.qty ? " disabled" : ""}><svg class="ico" aria-hidden="true"><use href="#i-plus"/></svg></button>
          </div>
        </div>
        <div class="line__side">
          <strong>${brl(i.unit * i.qty)}</strong>
          <button type="button" class="line__rm" data-act="rm" aria-label="Remover ${esc(i.name)}"><svg class="ico" aria-hidden="true"><use href="#i-trash"/></svg></button>
        </div>
      </li>`).join("");

    const t = P.totals(lines, "retirada");
    tween($("#cartSubtotal"), t.subtotal / 100, { format: money });
    tween($("#cartTotal"), t.subtotal / 100, { format: money });
    updateCheckoutTotals();
  }

  function updateCheckoutTotals() {
    const t = P.totals(lines, mode());
    $("#coSub").textContent = brl(t.subtotal);
    $("#coFee").textContent = brl(t.fee);
    $("#coFeeRow").hidden = mode() !== "delivery";
    $("#coTotal").textContent = brl(t.total);
  }

  function bump() {
    const b = $("#cartBtn");
    b.classList.remove("bump");
    void b.offsetWidth;
    b.classList.add("bump");
  }

  function fly(source, l) {
    if (reduced() || !source || !source.getBoundingClientRect) return;
    const from = source.getBoundingClientRect();
    const to = $("#cartBtn").getBoundingClientRect();
    if (!from.width || !to.width) return;
    const dot = document.createElement("div");
    dot.className = "fly";
    dot.style.backgroundImage = `url(assets/img/${l.img}-560.jpg)`;
    document.body.appendChild(dot);
    const sx = from.left + from.width / 2 - 28, sy = from.top + from.height / 2 - 28;
    const ex = to.left + to.width / 2 - 28, ey = to.top + to.height / 2 - 28;
    const a = dot.animate(
      [
        { transform: `translate(${sx}px,${sy}px) scale(1.1)`, opacity: 1 },
        { transform: `translate(${(sx + ex) / 2}px,${Math.min(sy, ey) - 90}px) scale(.8)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${ex}px,${ey}px) scale(.18)`, opacity: 0.2 },
      ],
      { duration: 780, easing: "cubic-bezier(.3,.7,.2,1)" }
    );
    a.onfinish = () => dot.remove();
  }

  /* ------------------------------ drawer ------------------------------- */
  const drawer = () => $("#drawer");
  const isOpen = () => drawer().classList.contains("open");

  function open(view) {
    lastFocus = document.activeElement;
    clearTimeout(open.t);
    drawer().classList.add("show");
    void drawer().offsetWidth; // reflow: permite animar a entrada depois do display
    drawer().setAttribute("aria-hidden", "false");
    drawer().classList.add("open");
    $("#scrim").hidden = false;
    requestAnimationFrame(() => $("#scrim").classList.add("open"));
    document.documentElement.classList.add("lock");
    show(view || "cart");
    $("#cartBtn").setAttribute("aria-expanded", "true");
    setTimeout(() => $("#drawerClose").focus(), 60);
  }

  function close() {
    drawer().classList.remove("open");
    drawer().setAttribute("aria-hidden", "true");
    open.t = setTimeout(() => drawer().classList.remove("show"), 650);
    $("#scrim").classList.remove("open");
    setTimeout(() => { $("#scrim").hidden = true; }, 380);
    document.documentElement.classList.remove("lock");
    $("#cartBtn").setAttribute("aria-expanded", "false");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function show(name) {
    ["Cart", "Checkout", "NoWa", "Sent"].forEach((n) => { $("#view" + n).hidden = n.toLowerCase() !== name.toLowerCase(); });
    const titles = { cart: "Seu carrinho", checkout: "Finalizar pedido", nowa: "Quase lá", sent: "Pedido enviado" };
    $("#drawerTitle").textContent = titles[name] || "Seu carrinho";
    const visible = $$(".drawer__view").find((x) => !x.hidden);
    const sc = visible && $(".drawer__scroll", visible);
    if (sc) sc.scrollTop = 0;
    if (name === "checkout") { restoreForm(); syncForm(); }
  }

  function trapFocus(e) {
    if (!isOpen() || e.key !== "Tab") return;
    const f = $$('a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])', drawer())
      .filter((el) => !el.closest("[hidden]") && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ----------------------------- checkout ------------------------------ */
  function rawForm() {
    const f = $("#viewCheckout");
    const v = (n) => (f.elements[n] && typeof f.elements[n].value === "string" ? f.elements[n].value : "");
    const payEl = $("input[name=pay]:checked", f);
    return {
      name: v("name"), mode: mode(), street: v("street"), district: v("district"), comp: v("comp"), ref: v("ref"),
      pay: payEl ? payEl.value : "", change: v("change"), notes: v("notes"),
      items: lines.map((l) => (l.id === "build" ? { id: "build", qty: l.qty, build: l.build } : { id: l.id, qty: l.qty })),
    };
  }

  function saveForm() {
    const d = rawForm();
    store.set(FORM_KEY, { name: P.cleanText(d.name, 60), mode: d.mode, street: P.cleanText(d.street, 100), district: P.cleanText(d.district, 60), comp: P.cleanText(d.comp, 40), ref: P.cleanText(d.ref, 60), pay: d.pay });
  }

  function restoreForm() {
    if (restoreForm.done) return;
    restoreForm.done = true;
    const d = store.get(FORM_KEY, null);
    if (!d || typeof d !== "object") return;
    const f = $("#viewCheckout");
    ["name", "street", "district", "comp", "ref"].forEach((k) => { if (typeof d[k] === "string" && f.elements[k]) f.elements[k].value = P.cleanText(d[k], 100); });
    if (d.mode === "delivery" || d.mode === "retirada") { const r = $(`input[name=mode][value="${d.mode}"]`, f); if (r) r.checked = true; }
    if (P.PAYMENTS.includes(d.pay)) { const r = $$("input[name=pay]", f).find((x) => x.value === d.pay); if (r) r.checked = true; }
  }

  function syncForm() {
    $("#addrBlock").hidden = mode() !== "delivery";
    const pay = (($("input[name=pay]:checked")) || {}).value;
    $("#changeBlock").hidden = pay !== "Dinheiro";
    const fee = P.totals([], "delivery").fee;
    $("#feeLabel").textContent = "+ " + brl(fee);
    updateCheckoutTotals();
  }

  function setErr(field, msg) {
    const wrap = $(`[data-field="${field}"]`);
    if (!wrap) return;
    const p = $(".err", wrap);
    if (p) p.textContent = msg || "";
    wrap.classList.toggle("invalid", !!msg);
    const input = $("input:not([type=radio]), textarea", wrap);
    if (input) input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  const FIELD_FOCUS = { name: "#fName", street: "#fStreet", district: "#fDistrict", pay: "input[name=pay]", change: "#fChange" };

  function showErrors(errors) {
    ["name", "street", "district", "pay", "change"].forEach((f) => setErr(f, errors[f] || ""));
    const first = ["name", "street", "district", "pay", "change"].find((f) => errors[f]);
    if (first) {
      const el = $(FIELD_FOCUS[first]);
      if (el) { el.focus(); el.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); }
    }
    if (errors.items) toast(errors.items, "warn");
  }

  const waNumber = () => String(typeof WHATSAPP_NUMBER === "string" ? WHATSAPP_NUMBER : "").replace(/\D/g, "");
  const waReady = () => /^\d{10,15}$/.test(waNumber());
  const apiBase = () => (typeof API_BASE === "string" && /^https?:\/\/[^\s]+$/.test(API_BASE) ? API_BASE.replace(/\/+$/, "") : "");

  /** Pede ao servidor o pedido oficial (preços recalculados lá). */
  async function askServer(raw) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const res = await fetch(apiBase() + "/api/order", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(raw),
        credentials: "omit", signal: ctl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { error: true, status: res.status, errors: data.errors || {}, message: data.message };
      if (typeof data.message !== "string" || !Number.isInteger(data.total)) return { network: true };
      return { ok: true, message: data.message, total: data.total };
    } catch (e) { return { network: true }; }
    finally { clearTimeout(timer); }
  }

  function openWhatsApp(msg) {
    const url = "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(msg);
    const a = $("#openWa");
    a.href = url;
    show("sent");
    // tenta abrir direto; se o navegador bloquear, o botão "Abrir WhatsApp" continua na tela
    try { a.click(); } catch (e) { /* botão manual */ }
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!lines.length) { toast("Seu carrinho está vazio.", "warn"); show("cart"); return; }

    const v = P.validateOrder(rawForm());
    showErrors(v.errors);
    if (!v.ok) return;
    saveForm();

    let message = P.buildMessage(v.order, v.lines, v.totals);

    if (apiBase()) {
      busy = true;
      const btn = $("#sendOrder");
      btn.disabled = true; btn.classList.add("is-loading");
      const r = await askServer(rawForm());
      btn.disabled = false; btn.classList.remove("is-loading");
      busy = false;
      if (r.error) {
        showErrors(r.errors);
        toast(r.status === 429 ? "Muitas tentativas. Aguarde um minuto e tente de novo." : (r.message || "O servidor recusou o pedido. Revise os dados."), "warn");
        return;
      }
      if (r.ok) {
        if (r.total !== v.totals.total) toast("Os valores foram atualizados pelo servidor.", "warn");
        message = r.message;
      } else toast("Sem conexão com o servidor. Usando o cálculo local.", "warn");
    }

    if (!waReady()) { $("#msgPreview").textContent = message; show("nowa"); return; }
    openWhatsApp(message);
  }

  async function copyMsg() {
    const text = $("#msgPreview").textContent;
    try { await navigator.clipboard.writeText(text); toast("Resumo copiado.", "ok"); }
    catch (e) {
      const r = document.createRange(); r.selectNodeContents($("#msgPreview"));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      toast("Selecione e copie o texto exibido.", "warn");
    }
  }

  /* ------------------------------- init -------------------------------- */
  function init() {
    render();
    $("#cartBtn").addEventListener("click", () => open("cart"));
    $("#drawerClose").addEventListener("click", close);
    $("#scrim").addEventListener("click", close);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) close(); trapFocus(e); });
    $$("[data-close-drawer]").forEach((a) => a.addEventListener("click", close));

    $("#cartLines").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-act]");
      if (!b) return;
      const key = b.closest(".line").dataset.key;
      const it = lines.find((i) => i.key === key);
      if (!it) return;
      if (b.dataset.act === "inc") setQty(key, it.qty + 1);
      if (b.dataset.act === "dec") setQty(key, it.qty - 1);
      if (b.dataset.act === "rm") remove(key);
    });

    $("#clearCart").addEventListener("click", () => clear());
    $("#goCheckout").addEventListener("click", () => { if (lines.length) show("checkout"); });
    $("#backToCart").addEventListener("click", () => show("cart"));
    $("#noWaBack").addEventListener("click", () => show("cart"));
    $("#copyMsg").addEventListener("click", copyMsg);
    $("#sentNew").addEventListener("click", () => { clear(true); show("cart"); close(); });
    $("#sentKeep").addEventListener("click", () => show("cart"));

    const form = $("#viewCheckout");
    form.addEventListener("submit", submit);
    form.addEventListener("change", (e) => { syncForm(); saveForm(); if (e.target.name === "pay") setErr("pay", ""); });
    form.addEventListener("input", (e) => {
      const wrap = e.target.closest(".field");
      if (wrap && wrap.classList.contains("invalid") && e.target.value.trim()) setErr(wrap.dataset.field, "");
    });

    // sincroniza entre abas (relendo e re-precificando pelo catálogo)
    window.addEventListener("storage", (e) => { if (e.key === KEY) { lines = P.sanitizeCart(store.get(KEY, [])); render(); } });
  }

  AV.cart = { add, open, close, clear, init, lines: () => lines, waReady };
})();
