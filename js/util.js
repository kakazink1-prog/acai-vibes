/* Utilitários compartilhados */
(function () {
  window.AV = window.AV || {};

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const money = (n) => brl.format(Math.round(n * 100) / 100);

  const reduced = () =>
    document.documentElement.classList.contains("still") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Tween de número (contador animado). */
  function tween(node, to, opts) {
    opts = opts || {};
    const fmt = opts.format || ((v) => String(Math.round(v)));
    const from = node._val != null ? node._val : opts.from != null ? opts.from : 0;
    node._val = to;
    if (reduced() || from === to) { node.textContent = fmt(to); return; }
    const dur = opts.duration || 600;
    const t0 = performance.now();
    cancelAnimationFrame(node._raf);
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      node.textContent = fmt(from + (to - from) * e);
      if (p < 1) node._raf = requestAnimationFrame(step);
    };
    node._raf = requestAnimationFrame(step);
  }

  /* Toasts */
  function toast(msg, kind) {
    const box = $("#toasts");
    if (!box) return;
    const el = document.createElement("div");
    el.className = "toast" + (kind ? " toast--" + kind : "");
    el.textContent = msg;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => {
      el.classList.remove("in");
      setTimeout(() => el.remove(), 400);
    }, 3200);
    while (box.children.length > 3) box.firstChild.remove();
  }

  /* Persistência segura */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  };

  AV.u = { $, $$, money, reduced, esc, tween, toast, store };
})();
