/* ==========================================================================
   Mapa Certeiro CBMPE 2027 - script da página de vendas (v2)
   ========================================================================== */

/* ---------------------------------------------------------------------------
   CONFIG - PREENCHA AQUI ANTES DE PUBLICAR
   - LINK_ESSENCIAL / LINK_COMPLETO: cole os links de checkout da Kiwify
     (ex.: "https://pay.kiwify.com.br/xxxxxxx"). Enquanto estiverem com o
     marcador original, os botões não levam a lugar nenhum (aviso no console).
   - PIXEL_ID: ID do Pixel da Meta (só números). Vazio = pixel NÃO carrega.
   - CNPJ, RAZAO_SOCIAL, ENDERECO, EMAIL_SUPORTE: substituem os marcadores
     [CNPJ], [RAZAO_SOCIAL], [ENDERECO] e [EMAIL_SUPORTE] em todas as páginas.
   - DATA_SIMULADA: só para testes (formato "AAAA-MM-DD"); deixe null em produção.
   ------------------------------------------------------------------------- */
var CONFIG = {
  LINK_ESSENCIAL: "https://pay.kiwify.com.br/tnSYRcC",
  LINK_COMPLETO: "https://pay.kiwify.com.br/xf9x6Fy",
  PIXEL_ID: "",
  CNPJ: "66.949.138/0001-40",
  RAZAO_SOCIAL: "Thomas Silva",
  ENDERECO: "Recife/PE",
  EMAIL_SUPORTE: "comercialthomas4@gmail.com",
  DATA_SIMULADA: null
};

(function () {
  "use strict";

  var PROVA = { y: 2027, m: 2, d: 28 };
  var TZ = "America/Recife";
  var LOTES = [
    { n: 1, ate: 20261231, fim: "31/12", ess: 27, com: 37 },
    { n: 2, ate: 20270125, fim: "25/01", ess: 37, com: 47 },
    { n: 3, ate: 20270227, fim: "27/02", ess: 47, com: 57 }
  ];
  var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ?data=AAAA-MM-DD também simula a data (só para testes locais) */
  function dataSimulada() {
    if (CONFIG.DATA_SIMULADA) return CONFIG.DATA_SIMULADA;
    try {
      var q = new URLSearchParams(location.search).get("data");
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return q;
    } catch (e) {}
    return null;
  }

  /* data de hoje no fuso de Recife -> {y,m,d} */
  function hoje(sim) {
    if (sim) {
      var p = sim.split("-");
      return { y: +p[0], m: +p[1], d: +p[2] };
    }
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
        .formatToParts(new Date());
      var o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      return { y: +o.year, m: +o.month, d: +o.day };
    } catch (e) {
      var n = new Date(Date.now() - 3 * 3600 * 1000); /* Recife = UTC-3, sem horário de verão */
      return { y: n.getUTCFullYear(), m: n.getUTCMonth() + 1, d: n.getUTCDate() };
    }
  }
  function key(t) { return t.y * 10000 + t.m * 100 + t.d; }
  function diasAte(t) {
    return Math.round((Date.UTC(PROVA.y, PROVA.m - 1, PROVA.d) - Date.UTC(t.y, t.m - 1, t.d)) / 86400000);
  }
  function estado(t) {
    var k = key(t), lote = null, i;
    for (i = 0; i < LOTES.length; i++) { if (k <= LOTES[i].ate) { lote = LOTES[i]; break; } }
    return { lote: lote, encerrado: !lote, dias: diasAte(t) };
  }
  function set(sel, txt) { $$(sel).forEach(function (el) { el.textContent = txt; }); }

  /* ---------------- render dependente da data ---------------- */
  var ultimoEstado = null;
  function render(sim) {
    var t = hoje(sim || dataSimulada());
    var st = estado(t), L = st.lote;
    var dias = st.dias;
    var diasTxt = dias < 0 ? "0" : String(dias);
    ultimoEstado = st;

    $$('[data-f="dias"]').forEach(function (el) {
      el.setAttribute("data-final", diasTxt);
      if (!el.hasAttribute("data-countdown") || el.getAttribute("data-done") === "1" || reduz) el.textContent = diasTxt;
    });

    var bar = $("#topbar-text");
    var prova = dias <= 0 ? "PROVA EM 28/02/2027" : dias === 1 ? "PROVA EM 28/02/2027 · FALTA 1 DIA" : "PROVA EM 28/02/2027 · FALTAM " + dias + " DIAS";
    if (bar) {
      if (st.encerrado) {
        bar.textContent = dias > 0 ? prova + " · VENDAS ENCERRADAS" : "Vendas encerradas";
      } else if (L.n === 1) {
        bar.textContent = prova + " · LOTE 1 ATÉ 31/12";
      } else if (L.n === 2) {
        bar.textContent = prova + " · LOTE 2 ATÉ 25/01";
      } else {
        bar.textContent = prova + " · ÚLTIMO LOTE · VENDAS ATÉ 27/02";
      }
    }

    document.body.classList.toggle("encerrado", st.encerrado);
    var enc = $("#encerrado");
    if (enc) enc.hidden = !st.encerrado;

    if (L) {
      set('[data-f="lote"]', String(L.n));
      set('[data-f="fim"]', L.fim);
      set('[data-f="p-ess"]', String(L.ess));
      set('[data-f="p-com"]', String(L.com));
      set('[data-f="depois"]', L.n === 3 ? "as vendas se encerram" : "o preço sobe");
      var prox = LOTES[L.n]; /* próximo lote (undefined no Lote 3) */
      var inicio = { 2: "01/01", 3: "26/01" };
      $$("[data-next]").forEach(function (el) {
        var plano = el.getAttribute("data-next");
        el.textContent = prox
          ? "No Lote " + prox.n + ", a partir de " + inicio[prox.n] + ": R$ " + (plano === "ess" ? prox.ess : prox.com)
          : "Último lote: vendas até 27/02/2027";
      });
    }

    $$("[data-lote]").forEach(function (row) {
      var n = +row.getAttribute("data-lote");
      var past = st.encerrado || (L && n < L.n);
      var cur = !!L && n === L.n;
      row.classList.toggle("past", !!past);
      row.classList.toggle("cur", cur);
      row.classList.toggle("next", !!L && n > L.n);
      if (cur) row.setAttribute("aria-current", "true"); else row.removeAttribute("aria-current");
      var tag = $(".lote-st", row);
      if (tag) tag.textContent = cur ? "Lote atual" : past ? "Encerrado" : "";
    });

    sticky.update && sticky.update();
    return st;
  }

  /* ---------------- links de compra + UTM ---------------- */
  function paramsRepassados() {
    var out = [];
    try {
      new URLSearchParams(location.search).forEach(function (v, k) {
        if (/^utm_/i.test(k) || k === "src" || k === "sck" || k === "fbclid") out.push([k, v]);
      });
    } catch (e) {}
    return out;
  }
  function montaLink(base) {
    if (!/^https?:\/\//i.test(base)) return base; /* marcador ainda não substituído */
    var ps = paramsRepassados();
    if (!ps.length) return base;
    try {
      var u = new URL(base);
      ps.forEach(function (p) { if (!u.searchParams.has(p[0])) u.searchParams.set(p[0], p[1]); });
      return u.toString();
    } catch (e) { return base; }
  }
  function configuraBotoes() {
    $$("[data-buy]").forEach(function (a) {
      var plano = a.getAttribute("data-buy");
      var base = plano === "essencial" ? CONFIG.LINK_ESSENCIAL : CONFIG.LINK_COMPLETO;
      a.setAttribute("href", montaLink(base));
      a.addEventListener("click", function (ev) {
        if (window.fbq) {
          window.fbq("track", "InitiateCheckout", { content_name: "Mapa Certeiro CBMPE 2027 - " + plano, content_category: plano });
        }
        if (!/^https?:\/\//i.test(base)) {
          if (window.console) console.warn("Link de checkout não configurado: preencha CONFIG." + (plano === "essencial" ? "LINK_ESSENCIAL" : "LINK_COMPLETO") + " em script.js");
          ev.preventDefault();
        }
      });
    });
  }

  /* ---------------- Pixel da Meta (só com PIXEL_ID) ---------------- */
  function pixel() {
    if (!CONFIG.PIXEL_ID) return;
    /* snippet padrão da Meta */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", CONFIG.PIXEL_ID);
    window.fbq("track", "PageView");
  }

  /* ---------------- marcadores [CNPJ] etc. ---------------- */
  function marcadores() {
    var map = { "[CNPJ]": CONFIG.CNPJ, "[RAZAO_SOCIAL]": CONFIG.RAZAO_SOCIAL, "[ENDERECO]": CONFIG.ENDERECO, "[EMAIL_SUPORTE]": CONFIG.EMAIL_SUPORTE };
    var any = Object.keys(map).some(function (k) { return map[k]; });
    if (!any) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, nodes = [];
    while ((n = w.nextNode())) { if (n.nodeValue.indexOf("[") > -1) nodes.push(n); }
    nodes.forEach(function (node) {
      var v = node.nodeValue;
      Object.keys(map).forEach(function (k) { if (map[k]) v = v.split(k).join(map[k]); });
      node.nodeValue = v;
    });
  }

  /* ---------------- comparador ---------------- */
  function comparador() {
    var c = $("#compare");
    if (!c) return;
    var r = $(".cmp-range", c);
    function upd() { c.style.setProperty("--pos", r.value + "%"); }
    r.addEventListener("input", upd);
    upd();
  }

  /* ---------------- zoom das páginas (dialog) ---------------- */
  function lightbox() {
    var lb = $("#lightbox");
    if (!lb || typeof lb.showModal !== "function") {
      /* sem <dialog>: abre a imagem em nova aba */
      $$("[data-zoom]").forEach(function (b) { b.addEventListener("click", function () { window.open(b.getAttribute("data-zoom"), "_blank", "noopener"); }); });
      return;
    }
    var img = $("#lb-img"), title = $("#lb-title"), scroller = $("#lb-scroll"), zoomBtn = $("#lb-zoom");
    var lista = [], atual = 0, last = null;
    $$("[data-zoom]").forEach(function (b) {
      var src = b.getAttribute("data-zoom");
      var im = $("img", b);
      var t = b.getAttribute("data-title") || (im && im.alt) || b.getAttribute("aria-label") || "";
      var ja = lista.filter(function (x) { return x.src === src; })[0];
      if (!ja) lista.push({ src: src, t: t, alt: im ? im.alt : t });
      else if (b.getAttribute("data-title")) ja.t = b.getAttribute("data-title");
      b.addEventListener("click", function () {
        last = b;
        abre(lista.map(function (x) { return x.src; }).indexOf(src));
      });
    });
    function zoom(on) {
      scroller.classList.toggle("zoomed", on);
      zoomBtn.setAttribute("aria-pressed", on ? "true" : "false");
      $("span", zoomBtn).textContent = on ? "Afastar" : "Aproximar";
    }
    function mostra(i) {
      atual = (i + lista.length) % lista.length;
      var it = lista[atual];
      img.src = it.src;
      img.alt = it.alt;
      title.textContent = it.t;
      scroller.scrollTop = 0; scroller.scrollLeft = 0;
    }
    function abre(i) {
      zoom(false);
      mostra(i);
      lb.showModal();
      document.documentElement.style.overflow = "hidden";
    }
    lb.addEventListener("close", function () {
      document.documentElement.style.overflow = "";
      img.removeAttribute("src");
      if (last) last.focus();
    });
    $("#lb-close").addEventListener("click", function () { lb.close(); });
    $("#lb-prev").addEventListener("click", function () { zoom(false); mostra(atual - 1); });
    $("#lb-next").addEventListener("click", function () { zoom(false); mostra(atual + 1); });
    zoomBtn.addEventListener("click", function () { zoom(!scroller.classList.contains("zoomed")); });
    img.addEventListener("click", function () { zoom(!scroller.classList.contains("zoomed")); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target === scroller) lb.close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { zoom(false); mostra(atual + 1); }
      if (e.key === "ArrowLeft") { zoom(false); mostra(atual - 1); }
    });
  }

  /* ---------------- FAQ: uma aberta por vez (fallback p/ navegadores sem details[name]) ---------------- */
  function faq() {
    var ds = $$(".faq details");
    ds.forEach(function (d) {
      d.addEventListener("toggle", function () {
        if (d.open) ds.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
  }

  /* ---------------- botão fixo no celular ---------------- */
  function sticky() {
    var s = $("#sticky-cta"), hero = $("#topo"), preco = $("#preco"), fim = $("#fechamento");
    if (!s || !("IntersectionObserver" in window)) return;
    var vis = { hero: true, preco: false, fim: false };
    function upd() {
      var esconde = vis.hero || vis.preco || vis.fim || document.body.classList.contains("encerrado") || window.innerWidth >= 720;
      s.hidden = esconde;
      document.body.classList.toggle("has-sticky", !esconde);
    }
    sticky.update = upd;
    function obs(el, k) {
      if (!el) return;
      new IntersectionObserver(function (e) { vis[k] = e[0].isIntersecting; upd(); }, { rootMargin: "0px 0px -80px 0px" }).observe(el);
    }
    obs(hero, "hero"); obs(preco, "preco"); obs(fim, "fim");
    window.addEventListener("resize", upd);
  }

  /* ---------------- anatomia: liga item da lista ao pino ---------------- */
  function anatomia() {
    var itens = $$(".anat-list li[data-pin]");
    function liga(n, on) {
      $$('[data-pin="' + n + '"]').forEach(function (el) { el.classList.toggle("on", on); });
    }
    itens.forEach(function (li) {
      var n = li.getAttribute("data-pin");
      li.addEventListener("mouseenter", function () { liga(n, true); });
      li.addEventListener("mouseleave", function () { liga(n, false); });
    });
  }

  /* ---------------- números que contam / barras que crescem ---------------- */
  function conta(el, alvo, dur) {
    if (reduz || !isFinite(alvo)) { el.textContent = String(alvo); return; }
    var t0 = null;
    function passo(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = String(Math.round(alvo * e));
      if (p < 1) requestAnimationFrame(passo); else el.setAttribute("data-done", "1");
    }
    requestAnimationFrame(passo);
  }
  function aoVer() {
    var bars = $(".bars");
    var nums = $$("[data-count]");
    var dias = $$("[data-countdown]");
    if (!("IntersectionObserver" in window)) {
      if (bars) bars.classList.add("in");
      dias.forEach(function (el) { el.textContent = el.getAttribute("data-final") || el.textContent; });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        if (el.classList.contains("bars")) { el.classList.add("in"); return; }
        if (el.hasAttribute("data-count")) { conta(el, +el.getAttribute("data-count"), 1100); return; }
        if (el.hasAttribute("data-countdown")) { conta(el, +(el.getAttribute("data-final") || 0), 1300); }
      });
    }, { threshold: .35 });
    if (bars) io.observe(bars);
    nums.forEach(function (el) { if (!reduz) el.textContent = "0"; io.observe(el); });
    dias.forEach(function (el) { if (!reduz) el.textContent = "0"; io.observe(el); });
  }

  /* ---------------- init ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    pixel();
    marcadores();
    if ($("#topbar")) {
      sticky();
      render();
      configuraBotoes();
      comparador();
      lightbox();
      faq();
      anatomia();
      aoVer();
      setInterval(function () { render(); }, 60 * 60 * 1000); /* reavalia a data a cada hora (sem contador de horas na tela) */
    }
  });

  window.MapaCerteiro = { render: render, estado: function (s) { return estado(hoje(s)); } };
})();
