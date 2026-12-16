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

  var nome = $('#f-nome'), tel = $('#f-tel'), paese = $('#f-paese');
  var errTel = $('#err-tel');

  /* il controllo vero dei numeri (libphonenumber) si carica solo quando serve, non rallenta la pagina */
  var lib = null, libInCorso = null;
  function caricaLib() {
    if (window.libphonenumber) { lib = window.libphonenumber; return Promise.resolve(lib); }
    if (libInCorso) return libInCorso;
    libInCorso = new Promise(function (ok) {
      var s = document.createElement('script');
      s.src = 'numeri.js?v=1'; s.async = true;
      s.onload = function () { lib = window.libphonenumber || null; ok(lib); };
      s.onerror = function () { libInCorso = null; ok(null); };
      document.head.appendChild(s);
    });
    return libInCorso;
  }
  /* si prepara appena il modulo si avvicina o lo si tocca */
  if ('IntersectionObserver' in window) {
    var ossMod = new IntersectionObserver(function (v) { if (v[0].isIntersecting) { caricaLib(); ossMod.disconnect(); } }, { rootMargin: '600px 0px' });
    ossMod.observe(form);
  }
  form.addEventListener('focusin', caricaLib, { once: true });

  /* numero incollato con + o 00: il prefisso si riconosce e non si raddoppia */
  function sistemaIncollato() {
    var v = tel.value.trim();
    if (!/^(\+|00)/.test(v) || !lib) return;
    try {
      var n = lib.parsePhoneNumber(v.replace(/^00/, '+'));
      if (n && n.country) {
        paese.value = n.country;
        tel.value = n.formatNational();
      }
    } catch (e) {}
  }
  tel.addEventListener('paste', function () { setTimeout(function () { caricaLib().then(sistemaIncollato); }, 0); });

  function finto(cifre) {
    if (/^(\d)\1+$/.test(cifre)) return true;
    var sale = '01234567890123456789', scende = '98765432109876543210';
    var coda = cifre.slice(-7);
    if (coda.length >= 7 && (sale.indexOf(coda) >= 0 || scende.indexOf(coda) >= 0)) return true;
    if (/(\d{2,3})\1{3,}/.test(cifre)) return true;
    if (/(\d)\1{6,}/.test(cifre)) return true;
    return false;
  }
  /* risponde: { ok, msg, e164 } */
  function esaminaTel() {
    var v = tel.value.trim();
    if (!v) return { ok: false, msg: 'Scrivi il numero su cui usi WhatsApp.' };
    if (/[a-z]/i.test(v)) return { ok: false, msg: 'Nel numero ci vanno solo cifre.' };
    var cifre = v.replace(/\D/g, '');
    if (lib) {
      var n = null;
      try { n = /^(\+|00)/.test(v) ? lib.parsePhoneNumber(v.replace(/^00/, '+')) : lib.parsePhoneNumber(v, paese.value); } catch (e) { n = null; }
      if (!n || !n.isValid()) {
        var nomeP = paese.options[paese.selectedIndex].text.replace(/^\+\d+\s*/, '');
        return { ok: false, msg: 'Questo numero non esiste in ' + nomeP + '. Controlla le cifre o il prefisso.' };
      }
      if (finto(String(n.nationalNumber))) return { ok: false, msg: 'Questo numero sembra di prova. Scrivi il tuo numero vero.' };
      var tipo = n.getType();
      if (tipo === 'FIXED_LINE') return { ok: false, msg: 'Questo è un numero fisso: scrivi il cellulare che usi su WhatsApp.' };
      if (tipo === 'PREMIUM_RATE' || tipo === 'TOLL_FREE' || tipo === 'SHARED_COST') return { ok: false, msg: 'Scrivi il cellulare che usi su WhatsApp.' };
      return { ok: true, e164: n.number, paese: n.country || paese.value };
    }
    /* riserva se il controllo non si carica: almeno la forma */
    if (cifre.length < 6 || cifre.length > 15) return { ok: false, msg: 'Il numero sembra troppo ' + (cifre.length < 6 ? 'corto' : 'lungo') + '. Controlla le cifre.' };
    if (finto(cifre)) return { ok: false, msg: 'Questo numero sembra di prova. Scrivi il tuo numero vero.' };
    var cod = (paese.options[paese.selectedIndex].text.match(/^\+(\d+)/) || [])[1] || '39';
    var e164 = /^(\+|00)/.test(v) ? '+' + cifre.replace(/^00/, '') : '+' + cod + cifre.replace(/^0(?=\d{8})/, cod === '39' ? '0' : '');
    return { ok: true, e164: e164, paese: paese.value, senzaControllo: true };
  }
  function mostraTel(r) {
    tel.setAttribute('aria-invalid', r.ok ? 'false' : 'true');
    errTel.textContent = r.ok ? '' : r.msg;
    errTel.hidden = r.ok;
    return r.ok;
  }
  function controlla(campo, valido, idErr) {
    var ok = valido(campo.value.trim());
    campo.setAttribute('aria-invalid', ok ? 'false' : 'true');
    mostraErr(idErr, !ok);
    return ok;
  }
  nome.addEventListener('blur', function () { if (nome.value) controlla(nome, function (v) { return v.length > 1; }, 'err-nome'); });
  tel.addEventListener('blur', function () { if (tel.value) caricaLib().then(function () { sistemaIncollato(); mostraTel(esaminaTel()); }); });
  paese.addEventListener('change', function () { if (tel.value && tel.getAttribute('aria-invalid') === 'true') mostraTel(esaminaTel()); });
  tel.addEventListener('input', function () { if (tel.getAttribute('aria-invalid') === 'true') { tel.setAttribute('aria-invalid', 'false'); errTel.hidden = true; } });

  /* dove va la richiesta: il nostro servizio (risponde subito); se non risponde, la strada di riserva */
  var INVIO = '';
  var RISERVA = 'https://formsubmit.co/ajax/f6b6f8b02a378b7c03226339f7f47d76';

  /* formsubmit a volte risponde lento (40-90 s) o con errore 500: se dice di no si riprova da soli fino a 2 volte,
     con una pausa; «inviato» compare solo quando risponde di sì */
  function inviaRiserva(dati, tentativo) {
    tentativo = tentativo || 1;
    var d = {};
    for (var k in dati) d[k] = dati[k];
    d._subject = 'Richiesta call dal sito: ' + dati.nome; d._template = 'table'; d._captcha = 'false';
    if (tentativo > 1) d._tentativo = String(tentativo);
    return fetch(RISERVA, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(d)
    }).then(function (r) { return r.json().then(function (j) { return r.ok && String(j.success) !== 'false'; }, function () { return r.ok; }); })
      .catch(function () { return false; })
      .then(function (ok) {
        if (ok || tentativo >= 3) return ok;
        return new Promise(function (via) { setTimeout(via, tentativo * 3000); }).then(function () { return inviaRiserva(dati, tentativo + 1); });
      });
  }
  function invia(dati) {
    if (!INVIO) return inviaRiserva(dati);
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
    return fetch(INVIO, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(dati), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(t); return r.json().then(function (j) { return j; }, function () { return { ok: false }; }); })
      .catch(function () { clearTimeout(t); return { ok: false, rete: true }; })
      .then(function (j) {
        if (j.ok) return true;
        if (j.campo === 'telefono') { mostraTel({ ok: false, msg: j.msg || 'Controlla il numero.' }); tel.focus(); return 'campo'; }
        if (j.troppi) return 'troppi';
        return inviaRiserva(dati);
      });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    out.textContent = '';
    var btn = $('#f-invia');
    if (btn.disabled) return;
    var a = controlla(nome, function (v) { return v.length > 1; }, 'err-nome');
    if (!a) { nome.focus(); return; }
    btn.disabled = true; btn.textContent = 'Invio in corso…';
    var rimetti = function () { btn.disabled = false; btn.textContent = 'Prenota la call gratuita'; };
    var attesaLib = lib ? Promise.resolve(lib) : Promise.race([caricaLib(), new Promise(function (ok) { setTimeout(ok, 2500); })]);
    attesaLib.then(function () {
      sistemaIncollato();
      var r = esaminaTel();
      if (!mostraTel(r)) { rimetti(); tel.focus(); return; }
      if ($('#f-miele').value) { rimetti(); fatto(); return; }
      var lento = setTimeout(function () { out.textContent = 'Sto inviando la richiesta. Può volerci anche un minuto, lascia aperta la pagina.'; }, 4000);
      var dati = {
        nome: nome.value.trim(),
        telefono: r.e164,
        paese: r.paese,
        telefono_scritto: tel.value.trim(),
        mestiere: scelto('mestiere'),
        provenienza_clienti: scelto('provenienza'),
        servizio: scelto('servizio'),
        instagram: $('#f-ig').value.trim() || '-',
        pezzi: campoPezzi.value || '-',
        pagina: location.href,
        _honey: $('#f-miele').value
      };
      invia(dati).then(function (ok) {
        clearTimeout(lento); out.textContent = ''; rimetti();
        if (ok === true) { fatto(); if (window.fbq) fbq('track', 'Lead'); }
        else if (ok === 'campo') {}
        else if (ok === 'troppi') { out.textContent = 'Abbiamo già ricevuto le tue richieste: ti scriviamo noi su WhatsApp.'; }
        else { out.textContent = 'Non è partito. Riprova tra un attimo.'; }
      });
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
