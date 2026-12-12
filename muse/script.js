/* Posts de Bolso · script da página de vendas */

/* ===================== EDITE AQUI ===================== */
var PRECO_LANCAMENTO = 'R$ 29,90';
var PRECO_NOVO = 'R$ 39,90';
// Fim do preço de lançamento (horário de Brasília/Recife, UTC-3). Não reinicia.
var FIM_LANCAMENTO = '2026-12-16T23:59:59-03:00';
/* ===================================================== */

(function () {
  'use strict';

  var doc = document;
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var hasIO = 'IntersectionObserver' in window;
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function setText(sel, txt) { all(sel).forEach(function (el) { el.textContent = txt; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function milhar(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }

  /* ---------- preços e datas a partir das constantes ---------- */
  var fim = new Date(FIM_LANCAMENTO).getTime();
  var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(FIM_LANCAMENTO);
  if (m) {
    var depois = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + 1));
    setText('[data-date-end]', m[3] + '/' + m[2]);
    setText('[data-date-after]', pad(depois.getUTCDate()) + '/' + pad(depois.getUTCMonth() + 1));
    setText('[data-day-after]', String(depois.getUTCDate()));
    setText('[data-date-full]', m[3] + '/' + m[2] + '/' + m[1] + ' às ' + m[4] + 'h' + m[5]);
  }
  setText('[data-price]', PRECO_LANCAMENTO);
  setText('[data-price-after]', PRECO_NOVO);

  /* ---------- contador ---------- */
  var bar = doc.getElementById('bar');
  var label = doc.getElementById('bar-label');
  var count = doc.getElementById('countdown');
  var timer = null;

  function encerrarLancamento() {
    setText('[data-price]', PRECO_NOVO);
    all('[data-launch]').forEach(function (el) { el.hidden = true; });
    all('[data-after]').forEach(function (el) { el.hidden = false; });
    if (label) label.textContent = 'Preço atualizado para ' + PRECO_NOVO;
    if (count) count.hidden = true;
    if (bar) bar.classList.add('bar--done');
  }

  function tick() {
    var diff = fim - Date.now();
    if (!(diff > 0)) {
      if (timer) clearInterval(timer);
      encerrarLancamento();
      return;
    }
    var s = Math.floor(diff / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var mi = Math.floor(s / 60); s -= mi * 60;
    if (count) count.textContent = d + 'd ' + pad(h) + 'h ' + pad(mi) + 'm ' + pad(s) + 's';
  }
  tick();
  if (fim > Date.now()) timer = setInterval(tick, 1000);

  /* ---------- links de compra: repassa UTMs e fbclid ---------- */
  var extra = [];
  try {
    new URLSearchParams(location.search).forEach(function (v, k) {
      if (/^utm_/i.test(k) || k === 'fbclid' || k === 'src' || k === 'sck') {
        extra.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
      }
    });
  } catch (e) { /* navegador antigo: segue sem parâmetros */ }

  all('.js-buy').forEach(function (a) {
    if (extra.length) {
      var href = a.getAttribute('href') || '';
      var hash = '';
      var i = href.indexOf('#');
      if (i > -1) { hash = href.slice(i); href = href.slice(0, i); }
      a.setAttribute('href', href + (href.indexOf('?') > -1 ? '&' : '?') + extra.join('&') + hash);
    }
    a.addEventListener('click', function () {
      if (typeof window.fbq === 'function') window.fbq('track', 'InitiateCheckout');
    });
  });

  /* ---------- número que conta ---------- */
  function animar(el, de, para, dur, fmt) {
    if (el._raf) cancelAnimationFrame(el._raf);
    if (reduce || de === para) { el.textContent = fmt(para); return; }
    var t0 = null;
    function passo(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(de + (para - de) * e));
      if (p < 1) el._raf = requestAnimationFrame(passo); else el._raf = 0;
    }
    el._raf = requestAnimationFrame(passo);
  }

  /* ---------- celular: alterna os 3 posts de exemplo ---------- */
  var phone = doc.getElementById('phone');
  if (phone) {
    var slides = all('.slide', phone);
    var dots = all('.phone__dots button', phone);
    var atual = 0, rodando = false, ciclo = null, visivel = true, sobre = false;

    var mostrar = function (i) {
      atual = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) {
        var on = k === atual;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      dots.forEach(function (d, k) {
        if (k === atual) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    };
    var parar = function () { if (ciclo) { clearInterval(ciclo); ciclo = null; } };
    var iniciar = function () {
      parar();
      if (reduce || !visivel || sobre || doc.hidden) return;
      ciclo = setInterval(function () { mostrar(atual + 1); }, 4600);
    };
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () { mostrar(k); iniciar(); });
    });
    phone.addEventListener('mouseenter', function () { sobre = true; parar(); });
    phone.addEventListener('mouseleave', function () { sobre = false; iniciar(); });
    phone.addEventListener('focusin', function () { sobre = true; parar(); });
    phone.addEventListener('focusout', function () { sobre = false; iniciar(); });
    doc.addEventListener('visibilitychange', iniciar);
    if (hasIO) {
      new IntersectionObserver(function (es) {
        visivel = es[0].isIntersecting;
        iniciar();
      }, { threshold: 0.2 }).observe(phone);
    } else {
      iniciar();
    }
  }

  /* ---------- faixa de rolagem: botão de pausa ---------- */
  var marq = doc.getElementById('marq');
  var marqBtn = doc.getElementById('marq-btn');
  if (marq && marqBtn) {
    marqBtn.addEventListener('click', function () {
      var p = marq.classList.toggle('is-paused');
      marqBtn.setAttribute('aria-pressed', p ? 'true' : 'false');
      marqBtn.setAttribute('aria-label', p ? 'Retomar a faixa de rolagem' : 'Pausar a faixa de rolagem');
    });
  }

  /* ---------- A conta ---------- */
  var range = doc.getElementById('c-range');
  if (range) {
    var elVal = doc.getElementById('c-val');
    var elTotal = doc.getElementById('c-total');
    var elLine = doc.getElementById('c-line');
    var elSr = doc.getElementById('c-sr');
    var pts = all('#c-dots i');
    var quick = all('.quick button');
    var radios = all('input[name="preco"]');
    var clientes = 5, preco = 300, exibido = 1500, srTimer = null;
    var fmtReais = function (n) { return 'R$ ' + milhar(n); };

    var atualizar = function () {
      var total = clientes * preco;
      elVal.firstChild.nodeValue = String(clientes);
      range.value = String(clientes);
      range.style.setProperty('--fill', ((clientes - 1) / 14 * 100) + '%');
      animar(elTotal, exibido, total, 520, fmtReais);
      exibido = total;
      var linha = clientes + (clientes === 1 ? ' cliente' : ' clientes') + ' a R$ ' + preco + ' por mês';
      elLine.textContent = linha;
      pts.forEach(function (p, i) { p.classList.toggle('on', i < clientes); });
      radios.forEach(function (r) { r.checked = (+r.value === preco); });
      quick.forEach(function (b) {
        b.setAttribute('aria-pressed', (+b.getAttribute('data-c') === clientes && +b.getAttribute('data-p') === preco) ? 'true' : 'false');
      });
      var unid = elVal.querySelector('small');
      if (unid) unid.textContent = clientes === 1 ? 'cliente' : 'clientes';
      clearTimeout(srTimer);
      srTimer = setTimeout(function () {
        elSr.textContent = linha + ': ' + fmtReais(total) + ' por mês. Valores ilustrativos, não é promessa nem garantia de ganho. O resultado varia.';
      }, 500);
    };

    range.addEventListener('input', function () { clientes = +range.value; atualizar(); });
    doc.getElementById('c-minus').addEventListener('click', function () { clientes = Math.max(1, clientes - 1); atualizar(); });
    doc.getElementById('c-plus').addEventListener('click', function () { clientes = Math.min(15, clientes + 1); atualizar(); });
    radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) { preco = +r.value; atualizar(); } }); });
    quick.forEach(function (b) {
      b.addEventListener('click', function () {
        clientes = +b.getAttribute('data-c');
        preco = +b.getAttribute('data-p');
        atualizar();
      });
    });
    atualizar();
  }

  /* ---------- linha do tempo: progresso que acende ao rolar ---------- */
  var tl = doc.getElementById('tl');
  if (tl) {
    var steps = all('.step', tl);
    var n0 = steps[0], nN = steps[steps.length - 1];
    var pendente = false;
    var medir = function () {
      var trackh = nN.offsetTop - n0.offsetTop;
      tl.style.setProperty('--trackh', trackh + 'px');
      var mid = window.innerHeight * 0.55;
      var r0 = n0.getBoundingClientRect().top + 20;
      var fill = reduce ? trackh : Math.max(0, Math.min(trackh, mid - r0));
      tl.style.setProperty('--fill', fill + 'px');
      steps.forEach(function (s) {
        var on = reduce || (s.getBoundingClientRect().top + 20 <= mid);
        s.classList.toggle('on', on);
      });
      pendente = false;
    };
    var agendar = function () {
      if (pendente) return;
      pendente = true;
      requestAnimationFrame(medir);
    };
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    window.addEventListener('load', agendar);
    medir();
  }

  /* ---------- barra fixa (celular): depois do hero, some na oferta e no fim ---------- */
  var fl = doc.getElementById('float');
  var hero = doc.getElementById('topo');
  var oferta = doc.getElementById('oferta-card');
  var final = doc.getElementById('cta-final');
  if (fl && hero && oferta && hasIO) {
    var heroIn = true, ofIn = false, fiIn = false;
    var flBtn = fl.querySelector('a');
    var upd = function () {
      var on = !heroIn && !ofIn && !fiIn;
      fl.classList.toggle('is-on', on);
      fl.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (flBtn) flBtn.tabIndex = on ? 0 : -1;
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === hero) heroIn = e.isIntersecting;
        else if (e.target === oferta) ofIn = e.isIntersecting;
        else fiIn = e.isIntersecting;
      });
      upd();
    }, { threshold: 0 });
    io.observe(hero);
    io.observe(oferta);
    if (final) io.observe(final);
  }

  /* ---------- entradas ao rolar e números que contam ---------- */
  var reveals = all('.reveal');
  var contadores = all('[data-count]');
  if (reduce || !hasIO) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    contadores.forEach(function (el) { el.textContent = '0'; });
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        all('[data-count]', e.target).forEach(function (c) {
          animar(c, 0, +c.getAttribute('data-count'), 900, String);
        });
        ro.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { ro.observe(el); });
    // contadores fora de um bloco .reveal: garante o valor final
    contadores.forEach(function (c) {
      if (!c.closest('.reveal')) c.textContent = c.getAttribute('data-count');
    });
  }
})();
