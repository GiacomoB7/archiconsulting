(function () {
  var ridotto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- apertura: le righe del titolo salgono ---------- */
  if (!ridotto) {
    document.documentElement.classList.add('js-carica');
    requestAnimationFrame(function () { requestAnimationFrame(function () { document.documentElement.classList.add('carica-fatto'); }); });
  }

  /* ---------- i tre pezzi ---------- */
  var pezzi = $$('.pezzo');
  var esito = $('#pezzi-esito');
  var campoPezzi = $('#f-pezzi');
  function aggiornaPezzi() {
    var mancano = pezzi.filter(function (p) { return p.getAttribute('aria-pressed') !== 'true'; }).map(function (p) { return p.dataset.nome; });
    var toccati = pezzi.some(function (p) { return p.dataset.toccato; });
    if (!toccati) return;
    if (campoPezzi) campoPezzi.value = mancano.length ? 'Mancano: ' + mancano.join(', ') : 'Dice di avere tutti e tre i pezzi';
    esito.textContent = '';
    if (!mancano.length) {
      esito.appendChild(document.createTextNode('Hai tutti e tre i pezzi: se le richieste comunque non arrivano, il problema è in come sono fatti, ed è proprio quello che guardiamo in call. '));
    } else {
      var elenco = mancano.length === 1 ? mancano[0] : mancano.slice(0, -1).join(', ') + ' e ' + mancano[mancano.length - 1];
      esito.appendChild(document.createTextNode((mancano.length === 1 ? 'Ti manca un pezzo: ' : 'Ti mancano ' + mancano.length + ' pezzi: ') + elenco + '. Se manca un pezzo, non funziona niente. '));
    }
    var a = document.createElement('a');
    a.href = '#prenota'; a.textContent = 'Lo guardiamo insieme in call';
    esito.appendChild(a);
  }
  pezzi.forEach(function (p) {
    p.addEventListener('click', function () {
      var on = p.getAttribute('aria-pressed') !== 'true';
      p.setAttribute('aria-pressed', on ? 'true' : 'false');
      p.dataset.toccato = '1';
      $('.pezzo-stato', p).textContent = on ? "Ce l'ho" : 'Tocca se ce l\'hai';
      aggiornaPezzi();
    });
  });

  /* ---------- messaggi: sempre tutti visibili, senza pulsante ---------- */
  var mess = $('.messaggi'), btnMess = $('#altri-messaggi');
  if (mess) mess.classList.add('tutti');
  if (btnMess) btnMess.remove();

  /* ---------- servizio scelto dall'indirizzo o dal pulsante ---------- */
  function scegliServizio(v) {
    var r = $$('input[name="servizio"]').filter(function (i) { return i.value === v; })[0];
    if (r) r.checked = true;
  }
  $$('[data-servizio]').forEach(function (b) { b.addEventListener('click', function () { scegliServizio(b.dataset.servizio); }); });
  try {
    var q = new URLSearchParams(location.search).get('servizio');
    var mappa = { 'Affiancamento': 'Affiancamento', 'Consulenza': 'Consulenza', 'Gestione Campagne': 'Gestione pubblicità', 'Gestione pubblicità': 'Gestione pubblicità', 'Consulting.AI': 'Coaching IA', 'Coaching IA': 'Coaching IA' };
    if (q && mappa[q]) scegliServizio(mappa[q]);
  } catch (e) {}

  /* ---------- modulo a due passi ---------- */
  var form = $('#modulo');
  var passo1 = $('[data-passo="1"]', form), passo2 = $('[data-passo="2"]', form);
  var out = $('#f-esito');
  function scelto(nome) { var c = $('input[name="' + nome + '"]:checked', form); return c ? c.value : ''; }
  function mostraErr(id, si) { var e = $('#' + id); if (e) e.hidden = !si; }
  $$('input[type="radio"]', form).forEach(function (i) { i.addEventListener('change', function () { mostraErr('err-' + i.name, false); }); });
  $('#f-avanti').addEventListener('click', function () {
    var ok = true;
    if (!scelto('mestiere')) { mostraErr('err-mestiere', true); ok = false; }
    if (!scelto('provenienza')) { mostraErr('err-provenienza', true); ok = false; }
    if (!ok) return;
    passo1.hidden = true; passo2.hidden = false;
    $('#f-nome').focus();
  });
  $('#f-indietro').addEventListener('click', function () { passo2.hidden = true; passo1.hidden = false; $('input[name="mestiere"]', form).focus(); });

  var nome = $('#f-nome'), tel = $('#f-tel');
  function telValido(v) { var d = v.replace(/[^\d+]/g, ''); return /^\+?\d{8,15}$/.test(d); }
  function controlla(campo, valido, idErr) {
    var ok = valido(campo.value.trim());
    campo.setAttribute('aria-invalid', ok ? 'false' : 'true');
    mostraErr(idErr, !ok);
    return ok;
  }
  nome.addEventListener('blur', function () { if (nome.value) controlla(nome, function (v) { return v.length > 1; }, 'err-nome'); });
  tel.addEventListener('blur', function () { if (tel.value) controlla(tel, telValido, 'err-tel'); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    out.textContent = '';
    var a = controlla(nome, function (v) { return v.length > 1; }, 'err-nome');
    var b = controlla(tel, telValido, 'err-tel');
    if (!a) { nome.focus(); return; }
    if (!b) { tel.focus(); return; }
    if ($('#f-miele').value) { fatto(); return; }
    var btn = $('#f-invia');
    btn.disabled = true; btn.textContent = 'Invio in corso…';
    var lento = setTimeout(function () { out.textContent = 'Sto inviando la richiesta. Può volerci anche un minuto, lascia aperta la pagina.'; }, 4000);
    var dati = {
      _subject: 'Richiesta call dal sito: ' + nome.value.trim(),
      _template: 'table', _captcha: 'false',
      nome: nome.value.trim(),
      telefono: tel.value.trim(),
      mestiere: scelto('mestiere'),
      provenienza_clienti: scelto('provenienza'),
      servizio: scelto('servizio'),
      instagram: $('#f-ig').value.trim() || '-',
      pezzi: campoPezzi.value || '-',
      pagina: location.href
    };
    fetch('https://formsubmit.co/ajax/f6b6f8b02a378b7c03226339f7f47d76', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(dati)
    }).then(function (r) { return r.json().then(function (j) { return r.ok && String(j.success) !== 'false'; }, function () { return r.ok; }); })
      .catch(function () { return false; })
      .then(function (ok) {
        clearTimeout(lento); out.textContent = ''; btn.disabled = false; btn.textContent = 'Prenota la call gratuita';
        if (ok) { fatto(); if (window.fbq) fbq('track', 'Lead'); }
        else { out.textContent = 'Non è partito. Riprova tra un attimo, oppure scrivici a info@archiconsulting.it.'; }
      });
  });
  function fatto() {
    form.reset(); passo1.hidden = true; passo2.hidden = true;
    var f = $('#f-fatto'); f.hidden = false; f.focus();
  }

  /* ---------- entrate allo scorrimento: titolo, testo, immagine ---------- */
  if (!ridotto && 'IntersectionObserver' in window) {
    $$('main section:not(.apertura)').forEach(function (s) {
      $$('.titolo-sezione, .testo-grande, .nota-lato, .pezzo, .due-colonne > div, .mosaico > *, .ricevi, .tappe li, .mat, .servizi-righe article, .lettera, .caso-testo, .caso-report, .messaggi-titolo, .passi li', s)
        .forEach(function (el, i) { el.classList.add('entra'); el.style.transitionDelay = Math.min(i % 6, 5) * 75 + 'ms'; });
    });
    var oss = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('dentro'); oss.unobserve(v.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    $$('.entra').forEach(function (el) { oss.observe(el); });
    var rete = function () { $$('.entra:not(.dentro)').forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight * 1.1) el.classList.add('dentro'); }); };
    setTimeout(rete, 1500);
    var attesa = null;
    addEventListener('scroll', function () { if (attesa) return; attesa = setTimeout(function () { attesa = null; rete(); }, 120); }, { passive: true });
  }

  /* ---------- pulsante fisso sul telefono, nascosto vicino al modulo ---------- */
  var bt = $('#barra-telefono'), pren = $('#prenota');
  function barra() {
    var r = pren.getBoundingClientRect();
    var vicino = r.top < innerHeight && r.bottom > 0;
    bt.classList.toggle('su', scrollY > innerHeight * 0.9 && !vicino);
  }
  addEventListener('scroll', barra, { passive: true });

  /* ---------- Pixel Meta solo con consenso ---------- */
  var KEY = 'ac_consenso_marketing';
  function avviaPixel() {
    if (window.fbq) return;
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '1757630538557229'); fbq('track', 'PageView');
  }
  function scelta(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    var b = $('#ac-cookie'); if (b) b.remove();
    document.body.classList.remove('cookie-aperto');
    if (v === 'si') avviaPixel();
  }
  var v = null; try { v = localStorage.getItem(KEY); } catch (e) {}
  if (v === 'si') avviaPixel();
  else if (v !== 'no') {
    var d = document.createElement('div');
    d.id = 'ac-cookie';
    d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Cookie');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:40;background:#191C20;color:#F7F8FA;padding:12px 16px;font-size:15px;line-height:1.4;display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;max-width:760px;margin:0 auto';
    d.innerHTML = '<span style="max-width:470px">Usiamo il Pixel Meta (cookie di marketing) solo per misurare le campagne. <a href="cookie.html" style="color:#F7F8FA">Cookie policy</a></span><span style="display:flex;gap:8px"><button type="button" id="ck-si" style="font:inherit;font-weight:600;background:#F7F8FA;color:#121316;border:0;padding:10px 18px;cursor:pointer">Accetta</button><button type="button" id="ck-no" style="font:inherit;background:transparent;color:#F7F8FA;border:0;padding:10px 14px;cursor:pointer;text-decoration:underline">Rifiuta</button></span>';
    document.body.appendChild(d);
    document.body.classList.add('cookie-aperto');
    $('#ck-si').onclick = function () { scelta('si'); };
    $('#ck-no').onclick = function () { scelta('no'); };
  }
})();
