/* Efeitos: loader, navegação, reveal, parallax, partículas, tilt, contadores */
(function () {
  const { $, $$, reduced, tween, toast } = AV.u;
  const root = document.documentElement;

  /* ------------------------------- loader ------------------------------ */
  function loader(done) {
    const L = $("#loader");
    const pct = $("#loaderPct");
    const fill = $(".loader__fill", L);
    let shown = 0, ready = false, finished = false;

    const finish = () => {
      if (finished) return; finished = true;
      pct.textContent = "100";
      if (fill) fill.style.transform = "translateY(0)";
      setTimeout(() => {
        L.classList.add("done");
        root.classList.add("is-ready");
        done && done();
        setTimeout(() => L.remove(), 900);
      }, reduced() ? 0 : 350);
    };

    if (reduced()) { finish(); return; }

    const hero = $(".hero__cup");
    const imgOk = !hero || hero.complete
      ? Promise.resolve()
      : new Promise((r) => { hero.addEventListener("load", r, { once: true }); hero.addEventListener("error", r, { once: true }); });
    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.all([imgOk, fonts]).then(() => { ready = true; });

    const t0 = performance.now();
    const MIN = 1500;
    const tick = (t) => {
      const el = t - t0;
      const target = ready ? Math.min(100, (el / MIN) * 100) : Math.min(88, (el / MIN) * 88);
      shown += (target - shown) * 0.16;
      const v = Math.min(100, Math.round(shown));
      pct.textContent = v;
      if (fill) fill.style.transform = `translateY(${100 - v}%)`;
      if ((ready && el > MIN && shown > 98.5) || el > 6000) finish();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ------------------------------ navegação ---------------------------- */
  function nav() {
    const bar = $("#nav");
    const onScroll = () => bar.classList.toggle("scrolled", window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const burger = $("#burger");
    const menu = $("#mobileMenu");
    const set = (open) => {
      root.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open);
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      menu.setAttribute("aria-hidden", !open);
      if (open) $("a", menu).focus({ preventScroll: true });
    };
    burger.addEventListener("click", () => set(!root.classList.contains("menu-open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("menu-open")) { set(false); burger.focus(); } });
    window.addEventListener("resize", () => { if (window.innerWidth > 1020) set(false); });
    AV.fx.closeMenu = () => set(false);

    // scrollspy
    const ids = ["inicio", "cardapio", "monte", "sobre", "contato"];
    const map = { vendidos: "cardapio", avaliacoes: "sobre" };
    const links = $$(".nav__links a[data-spy]");
    const secs = $$("main > section");
    let raf = 0;
    const spy = () => {
      raf = 0;
      let cur = "inicio";
      const line = window.innerHeight * 0.35;
      secs.forEach((s) => { if (s.getBoundingClientRect().top <= line) cur = s.id; });
      cur = map[cur] || cur;
      links.forEach((a) => { if (a.dataset.spy === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
    spy();
  }

  /* ------------------------------- reveal ------------------------------ */
  function reveal() {
    const els = $$("[data-reveal]");
    if (reduced() || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting);
      vis.forEach((e, i) => {
        e.target.style.transitionDelay = i * 80 + "ms";
        e.target.classList.add("in");
        io.unobserve(e.target);
        setTimeout(() => (e.target.style.transitionDelay = ""), 1200);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach((e) => io.observe(e));
  }

  /* ---------------------- parallax (scroll + mouse) -------------------- */
  function parallax() {
    if (reduced()) return;
    const hero = $(".hero");
    const sy = (y) => hero.style.setProperty("--sy", y.toFixed(1));
    let ticking = false;
    const onScroll = () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        if (y < window.innerHeight * 1.3) sy(y);
        $$("[data-par]").forEach((n) => {
          const r = n.getBoundingClientRect();
          if (r.bottom < -200 || r.top > innerHeight + 200) return;
          const off = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(n.dataset.par);
          n.style.setProperty("--py", off.toFixed(1) + "px");
        });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (window.matchMedia("(pointer: fine)").matches) {
      let mx = 0, my = 0, cx = 0, cy = 0, run = false;
      const loop = () => {
        cx += (mx - cx) * 0.07; cy += (my - cy) * 0.07;
        hero.style.setProperty("--mx", cx.toFixed(3)); hero.style.setProperty("--my", cy.toFixed(3));
        if (Math.abs(mx - cx) > 0.001 || Math.abs(my - cy) > 0.001) requestAnimationFrame(loop); else run = false;
      };
      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5;
        if (!run) { run = true; requestAnimationFrame(loop); }
      });
      hero.addEventListener("pointerleave", () => { mx = 0; my = 0; if (!run) { run = true; requestAnimationFrame(loop); } });
    }
  }

  /* ----------------------------- partículas ---------------------------- */
  function dust() {
    const c = $("#dust");
    if (!c) return;
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => root.classList.toggle("hero-off", !e[0].isIntersecting)).observe($(".hero"));
    const ctx = c.getContext("2d");
    let w = 0, h = 0, dpr = 1, parts = [], visible = true, rafId = 0;
    const COLORS = ["255,200,46", "201,176,255", "255,255,255", "155,87,255"];

    function size() {
      const r = c.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(window.innerWidth < 900 ? 24 : 70, Math.round((w * h) / 20000));
      parts = Array.from({ length: n }, () => spawn(true));
    }
    function spawn(any) {
      return {
        x: Math.random() * w, y: any ? Math.random() * h : h + 10,
        r: Math.random() * 2 + 0.6, v: Math.random() * 0.35 + 0.08, d: (Math.random() - 0.5) * 0.25,
        a: Math.random() * 0.6 + 0.2, t: Math.random() * 6.28, col: COLORS[(Math.random() * COLORS.length) | 0], s: Math.random() > 0.8,
      };
    }
    function draw(still) {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        if (!still) { p.y -= p.v; p.x += p.d + Math.sin(p.t) * 0.1; p.t += 0.02; if (p.y < -10) Object.assign(p, spawn(false)); }
        const tw = 0.6 + Math.sin(p.t * 2) * 0.4;
        ctx.fillStyle = `rgba(${p.col},${(p.a * tw).toFixed(3)})`;
        if (p.s) {
          const q = p.r * 3;
          ctx.beginPath(); ctx.moveTo(p.x, p.y - q); ctx.quadraticCurveTo(p.x, p.y, p.x + q, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + q); ctx.quadraticCurveTo(p.x, p.y, p.x - q, p.y); ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - q); ctx.fill();
        } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
      }
    }
    function loop() { if (visible && !document.hidden) draw(false); rafId = requestAnimationFrame(loop); }

    size();
    if (reduced()) { draw(true); return; }
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(c);
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 200); });
    loop();
  }

  /* -------------------------------- tilt ------------------------------- */
  function tilt() {
    if (reduced() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let cur = null;
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest && e.target.closest(".card, .big, .rcard");
      if (cur && cur !== card) reset(cur);
      cur = card;
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", ((0.5 - py) * 7).toFixed(2) + "deg");
      card.style.setProperty("--ry", ((px - 0.5) * 9).toFixed(2) + "deg");
      card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      card.classList.add("tilting");
    });
    document.addEventListener("pointerleave", () => cur && reset(cur));
    function reset(c) { c.classList.remove("tilting"); c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); }
  }

  /* ----------------------------- contadores ---------------------------- */
  function counters() {
    const nodes = $$("[data-count]");
    const fmt = (v) => Math.round(v).toLocaleString("pt-BR");
    const run = (n) => tween(n, Number(n.dataset.target) || 0, { format: fmt, duration: 1600, from: 0 });
    if (reduced() || !("IntersectionObserver" in window)) { nodes.forEach((n) => { n.textContent = fmt(Number(n.dataset.target) || 0); }); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
    nodes.forEach((n) => io.observe(n));
  }

  /* ------------------------- horário de funcionamento ------------------ */
  function hours() {
    const S = { 0: [12, 22], 1: [11, 22], 2: [11, 22], 3: [11, 22], 4: [11, 22], 5: [11, 23.5], 6: [11, 23.5] };
    const fmt = (h) => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return mm ? `${hh}h${String(mm).padStart(2, "0")}` : `${hh}h`; };
    const now = new Date();
    const day = now.getDay();
    const hr = now.getHours() + now.getMinutes() / 60;
    $$("#hoursTable tr").forEach((tr) => { if (tr.dataset.days.split(",").map(Number).includes(day)) tr.classList.add("today"); });
    const [o, c] = S[day];
    const pill = $("#openPill");
    pill.hidden = false;
    if (hr >= o && hr < c) { pill.textContent = "Aberto agora · fecha às " + fmt(c); pill.classList.add("is-open"); }
    else {
      const next = hr < o ? o : S[(day + 1) % 7][0];
      pill.textContent = "Fechado · abre " + (hr < o ? "hoje" : "amanhã") + " às " + fmt(next);
    }
  }

  /* --------------------- botões demonstrativos / rodapé ---------------- */
  function misc() {
    $("#year").textContent = new Date().getFullYear();
    $("#openLocation").addEventListener("click", () => {
      if (typeof LOCATION_URL === "string" && /^https?:\/\//.test(LOCATION_URL)) window.open(LOCATION_URL, "_blank", "noopener");
      else toast("Endereço demonstrativo. A loja ainda não configurou o link do mapa.", "warn");
    });
    $("#social").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-net]");
      if (!b) return;
      const url = (typeof SOCIAL_LINKS === "object" && SOCIAL_LINKS[b.dataset.net]) || "";
      if (/^https?:\/\//.test(url)) window.open(url, "_blank", "noopener");
      else toast("Rede social demonstrativa. Ainda não há perfil configurado.", "warn");
    });
  }

  AV.fx = { loader, nav, reveal, parallax, dust, tilt, counters, hours, misc };
})();
