/* ==========================================================================
   Precificação, saneamento e validação de pedidos.

   ATENÇÃO — este arquivo roda em DOIS lugares com o mesmo código:
   1. No navegador: apenas PRÉVIA para o cliente (nunca é fonte de verdade).
   2. No servidor (server/server.js carrega este arquivo num sandbox `vm`):
      é lá que o preço oficial é recalculado a partir do catálogo (data.js),
      usando só IDs e quantidades enviados pelo cliente. Preço, nome e
      adicionais vindos do navegador são sempre ignorados.
   ========================================================================== */
(function () {
  const W = window;
  W.AV = W.AV || {};
  const D = W.AV.data;

  const LIMITS = { qty: 20, lines: 30, name: 60, street: 100, district: 60, comp: 40, ref: 60, notes: 300 };
  const PAYMENTS = ["Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro"];
  const MODES = ["retirada", "delivery"];

  const toCents = (n) => Math.round(Number(n) * 100);
  const byId = (list, id) => list.find((x) => x.id === id);

  /** Formato monetário determinístico (igual no navegador e no servidor). */
  function money(cents) {
    const s = (Math.abs(cents) / 100).toFixed(2);
    const [i, d] = s.split(".");
    return (cents < 0 ? "-" : "") + "R$ " + i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + d;
  }

  /** Taxa de entrega em centavos (config.js). Valor inválido vira 0. */
  function feeCents() {
    const f = typeof DELIVERY_FEE !== "undefined" ? Number(DELIVERY_FEE) : 0;
    return Number.isFinite(f) && f >= 0 && f < 1000 ? toCents(f) : 0;
  }

  /**
   * Normaliza texto livre: remove caracteres de controle, bidi/zero-width,
   * marcação de formatação do WhatsApp (* _ ~ `) e sinais < > \ ,
   * colapsa espaços e limita o tamanho. Nunca devolve HTML utilizável.
   */
  function cleanText(v, max) {
    if (typeof v !== "string") return "";
    return v
      .normalize("NFC")
      .replace(/[\u0000-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g, " ")
      .replace(/[*_~`<>\\]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  /* ------------------------------ montagem ------------------------------ */
  function pickMany(list, arr) {
    if (arr == null) return [];
    if (!Array.isArray(arr) || arr.length > list.length) return null;
    const out = [];
    for (const id of arr) {
      const it = byId(list, String(id));
      if (!it) return null;
      if (!out.includes(it)) out.push(it);
    }
    return out.sort((a, b) => list.indexOf(a) - list.indexOf(b));
  }

  function normBuild(b) {
    if (!b || typeof b !== "object") return null;
    const B = D.BUILDER;
    const size = byId(B.sizes, String(b.size));
    const base = byId(B.bases, String(b.base));
    const fr = pickMany(B.fruits, b.fruits);
    const ex = pickMany(B.extras, b.extras);
    const tp = pickMany(B.toppings, b.tops);
    if (!size || !base || !fr || !ex || !tp) return null;
    return { size, base, fr, ex, tp };
  }

  const sumCents = (arr) => arr.reduce((n, x) => n + toCents(x.price), 0);

  /**
   * Monta uma linha de pedido a partir de { id, qty, build? }.
   * strict = true  → quantidade inválida rejeita a linha (servidor).
   * strict = false → quantidade é ajustada para 1..20 (restauração local).
   */
  function priceLine(raw, strict) {
    if (!raw || typeof raw !== "object" || typeof raw.id !== "string") return null;
    let qty = Number(raw.qty);
    if (strict) {
      if (!Number.isInteger(qty) || qty < 1 || qty > LIMITS.qty) return null;
    } else {
      qty = Number.isFinite(qty) ? Math.min(LIMITS.qty, Math.max(1, Math.floor(qty))) : 1;
    }

    if (raw.id === "build") {
      const n = normBuild(raw.build);
      if (!n) return null;
      const unit = toCents(n.size.price) + toCents(n.base.price) + sumCents(n.fr) + sumCents(n.ex) + sumCents(n.tp);
      const ids = (a) => a.map((x) => x.id);
      const build = { size: n.size.id, base: n.base.id, fruits: ids(n.fr), extras: ids(n.ex), tops: ids(n.tp) };
      const opts = ["Base: " + n.base.label];
      if (n.fr.length) opts.push("Frutas: " + n.fr.map((x) => x.label).join(", "));
      if (n.ex.length) opts.push("Acompanhamentos: " + n.ex.map((x) => x.label).join(", "));
      if (n.tp.length) opts.push("Coberturas: " + n.tp.map((x) => x.label).join(", "));
      return {
        id: "build", key: "build|" + JSON.stringify(build), name: "Açaí " + n.size.label + " montado por você",
        unit, qty, img: "tradicional", crop: { s: 1.1, x: 50, y: 40 }, opts, build,
      };
    }

    const p = byId(D.PRODUCTS, raw.id);
    if (!p) return null;
    return { id: p.id, key: p.id, name: p.name, unit: toCents(p.price), qty, img: p.img, crop: p.crop || {}, opts: [] };
  }

  /** Saneia a lista lida do localStorage: descarta o que não existe no catálogo e junta duplicados. */
  function sanitizeCart(list) {
    if (!Array.isArray(list)) return [];
    const out = [];
    for (const raw of list.slice(0, LIMITS.lines * 2)) {
      const l = priceLine(raw, false);
      if (!l) continue;
      const dup = out.find((x) => x.key === l.key);
      if (dup) dup.qty = Math.min(LIMITS.qty, dup.qty + l.qty);
      else out.push(l);
      if (out.length >= LIMITS.lines) break;
    }
    return out;
  }

  const toStorage = (lines) => lines.map((l) => (l.id === "build" ? { id: "build", qty: l.qty, build: l.build } : { id: l.id, qty: l.qty }));

  function totals(lines, mode) {
    const subtotal = lines.reduce((n, l) => n + l.unit * l.qty, 0);
    const fee = mode === "delivery" ? feeCents() : 0;
    return { subtotal, fee, total: subtotal + fee };
  }

  /* ------------------------------ pedido ------------------------------- */
  /**
   * Valida e normaliza um pedido completo. Usado no cliente (para mostrar erros
   * por campo) e, obrigatoriamente, no servidor (que ignora qualquer preço enviado).
   */
  function validateOrder(raw) {
    const errors = {};
    const r = raw && typeof raw === "object" ? raw : {};

    const order = {
      name: cleanText(r.name, LIMITS.name),
      mode: MODES.includes(r.mode) ? r.mode : null,
      street: cleanText(r.street, LIMITS.street),
      district: cleanText(r.district, LIMITS.district),
      comp: cleanText(r.comp, LIMITS.comp),
      ref: cleanText(r.ref, LIMITS.ref),
      pay: PAYMENTS.includes(r.pay) ? r.pay : "",
      change: "",
      notes: cleanText(r.notes, LIMITS.notes),
    };

    if (order.name.length < 2) errors.name = "Informe seu nome para identificarmos o pedido.";
    if (!order.mode) errors.mode = "Escolha retirada ou delivery.";
    if (order.mode === "delivery") {
      if (order.street.length < 4) errors.street = "Informe a rua e o número para a entrega.";
      if (order.district.length < 2) errors.district = "Informe o bairro.";
    } else { order.street = order.district = order.comp = order.ref = ""; }
    if (!order.pay) errors.pay = "Escolha a forma de pagamento.";

    if (order.pay === "Dinheiro" && r.change != null && String(r.change).trim() !== "") {
      const c = String(r.change).trim();
      if (!/^\d{1,5}([.,]\d{1,2})?$/.test(c)) errors.change = "Use só números, por exemplo 50,00.";
      else order.change = c.replace(".", ",");
    }

    const src = Array.isArray(r.items) ? r.items : [];
    const lines = [];
    if (!src.length || src.length > LIMITS.lines) errors.items = "O carrinho está vazio ou tem itens demais.";
    else {
      for (const it of src) {
        const l = priceLine(it, true);
        if (!l) { errors.items = "Há um item inválido no carrinho."; break; }
        const dup = lines.find((x) => x.key === l.key);
        if (dup) { dup.qty += l.qty; if (dup.qty > LIMITS.qty) { errors.items = "Quantidade acima do limite por item."; break; } }
        else lines.push(l);
      }
    }

    const t = totals(lines, order.mode);
    return { ok: Object.keys(errors).length === 0, errors, order, lines, totals: t };
  }

  /** Mensagem canônica enviada ao WhatsApp (texto puro, sem HTML). */
  function buildMessage(order, lines, t) {
    const L = [];
    L.push("*NOVO PEDIDO — AÇAÍ VIBES*");
    L.push("--------------------------");
    L.push("*Cliente:* " + order.name);
    L.push("*Recebimento:* " + (order.mode === "delivery" ? "Delivery" : "Retirada na loja"));
    if (order.mode === "delivery") {
      L.push("*Endereço:* " + order.street + " — " + order.district + (order.comp ? " — " + order.comp : ""));
      if (order.ref) L.push("*Referência:* " + order.ref);
    }
    L.push("*Pagamento:* " + order.pay + (order.pay === "Dinheiro" && order.change ? " (troco para R$ " + order.change + ")" : ""));
    L.push("");
    L.push("*ITENS DO PEDIDO*");
    lines.forEach((i, n) => {
      L.push(`${n + 1}) ${i.qty}x ${i.name} — ${money(i.unit)} un. = ${money(i.unit * i.qty)}`);
      if (i.opts.length) L.push("    Detalhes: " + i.opts.join(" | "));
    });
    L.push("");
    L.push("Subtotal: " + money(t.subtotal));
    if (order.mode === "delivery") L.push("Taxa de entrega: " + money(t.fee));
    L.push("*TOTAL: " + money(t.total) + "*");
    if (order.notes) { L.push(""); L.push("*Observações:* " + order.notes); }
    return L.join("\n");
  }

  W.AV.pricing = { LIMITS, PAYMENTS, money, cleanText, priceLine, sanitizeCart, toStorage, totals, validateOrder, buildMessage };
})();
