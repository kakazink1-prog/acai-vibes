/* Inicialização. Cada módulo roda isolado: se um falhar, o resto do site continua. */
(function () {
  const safe = (name, fn) => {
    try { fn(); } catch (err) { console.error("[Açaí Vibes] falha em " + name, err); }
  };

  safe("carrinho", () => AV.cart.init());
  safe("cardápio", () => AV.menu.init());
  safe("montador", () => AV.builder.init());
  safe("navegação", () => AV.fx.nav());
  safe("contadores", () => AV.fx.counters());
  safe("horários", () => AV.fx.hours());
  safe("extras", () => AV.fx.misc());
  safe("tilt", () => AV.fx.tilt());
  safe("partículas", () => AV.fx.dust());
  safe("parallax", () => AV.fx.parallax());
  safe("reveal", () => AV.fx.reveal());
  safe("loader", () => AV.fx.loader());

  // rede de segurança: nunca deixar o loader preso
  setTimeout(() => {
    const l = document.getElementById("loader");
    if (l) { l.classList.add("done"); document.documentElement.classList.add("is-ready"); setTimeout(() => l.remove(), 800); }
  }, 8000);
})();
