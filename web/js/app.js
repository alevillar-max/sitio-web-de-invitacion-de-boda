/* Invitación de boda: lógica de la página. Todos los datos vienen de window.BODA (js/config.js). */
(function () {
  'use strict';

  var C = window.BODA;
  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var REDUCIR = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CLAVE_ABIERTA = 'boda-abierta';
  var CLAVE_MUSICA = 'boda-musica';

  function guardar(tipo, k, v) { try { window[tipo].setItem(k, v); } catch (e) { /* modo privado */ } }
  function leer(tipo, k) { try { return window[tipo].getItem(k); } catch (e) { return null; } }
  function borrar(tipo, k) { try { window[tipo].removeItem(k); } catch (e) { /* nada */ } }

  if (gsap && ST) gsap.registerPlugin(ST);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* ================= Datos derivados de la configuración ================= */
  var TZ = C.fecha.zonaHoraria;
  var INICIO = new Date(C.fecha.inicio);
  var FIN = new Date(C.fecha.fin);
  var OFFSET = (C.fecha.inicio.match(/([+-]\d\d:\d\d|Z)$/) || ['', '+00:00'])[0];

  function partes(fecha, opciones) {
    var o = Object.assign({ timeZone: TZ }, opciones);
    var r = {};
    new Intl.DateTimeFormat('es-ES', o).formatToParts(fecha).forEach(function (p) { r[p.type] = p.value; });
    return r;
  }
  function diaLocal(fecha) { // AAAA-MM-DD en la zona horaria de la boda
    var p = partes(fecha, { year: 'numeric', month: '2-digit', day: '2-digit' });
    return p.year + '-' + p.month + '-' + p.day;
  }
  function capitalizar(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  var pf = partes(INICIO, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  var pn = partes(INICIO, { day: '2-digit', month: '2-digit', year: '2-digit' });
  var dia = String(parseInt(pf.day, 10));

  var n1 = C.pareja.nombre1, n2 = C.pareja.nombre2;
  var vosotros = C.pareja.tratamiento === 'vosotros';
  var primera = C.pareja.voz !== 'ellos';
  var pron = vosotros ? 'os' : 'los';

  var limite = C.asistencia.fechaLimite ? new Date(C.asistencia.fechaLimite + 'T23:59:59' + OFFSET) : null;
  var limiteTexto = limite ? (function () {
    var p = partes(limite, { day: 'numeric', month: 'long', year: 'numeric' });
    return p.day + ' de ' + p.month + ' de ' + p.year;
  })() : '';

  var campos = {
    nombre1: n1,
    nombre2: n2,
    monograma: n1.charAt(0).toUpperCase() + ' · ' + n2.charAt(0).toUpperCase(),
    fechaCorta: pn.day + '.' + pn.month + '.' + pn.year,
    fechaLarga: capitalizar(pf.weekday) + ' · ' + dia + ' de ' + pf.month + ' de ' + pf.year,
    fechaYHora: capitalizar(pf.weekday) + ' ' + dia + ' de ' + pf.month + ' de ' + pf.year + ' · ' + pf.hour + ':' + pf.minute + ' h',
    fraseInvitacion: primera
      ? pron + ' invitamos a celebrar con nosotros este día tan especial'
      : pron + ' invitan a celebrar con ellos este día tan especial',
    despedida: primera ? '¡' + capitalizar(pron) + ' esperamos!' : '¡' + capitalizar(pron) + ' esperan!',
    vestimentaEstilo: C.vestimenta ? C.vestimenta.estilo : '',
    textoLimite: limite
      ? (Date.now() > limite.getTime()
        ? 'El plazo para confirmar terminó el ' + limiteTexto + ', pero aún puedes escribirnos.'
        : 'Por favor, confirma antes del ' + limiteTexto + '.')
      : '',
  };

  $$('[data-campo]').forEach(function (el) {
    var v = campos[el.getAttribute('data-campo')];
    if (v != null) el.textContent = v;
  });
  // Lugares: el primero empieza a la hora de fecha.inicio
  var horaInicio = pf.hour + ':' + pf.minute;
  C.lugares.forEach(function (l, i) {
    var div = document.createElement('div');
    div.className = 'lugar'; div.setAttribute('data-reveal', '');
    var linea = function (cls, txt) { var p = document.createElement('p'); p.className = cls; p.textContent = txt; div.appendChild(p); };
    linea('lugar__momento', l.momento + ' · ' + (i === 0 || !l.hora ? horaInicio : l.hora));
    linea('ubicacion__nombre', l.nombre);
    linea('ubicacion__direccion', [l.direccion, l.ciudad].filter(Boolean).join(', '));
    var a = document.createElement('a');
    a.className = 'boton'; a.href = l.mapa; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = 'Cómo llegar';
    a.setAttribute('aria-label', 'Cómo llegar a ' + l.nombre);
    div.appendChild(a);
    $('#lugares').appendChild(div);
  });
  $('.cierre__sello').alt = 'Sello de cera con el monograma ' + campos.monograma;
  $('#img-lugar').alt = C.ilustracionLugarAlt || '';

  // Aviso de borrador
  if (C.pendientes && C.pendientes.length) {
    var b = $('#borrador');
    b.textContent = 'Borrador · faltan ' + C.pendientes.length + ' datos';
    b.hidden = false;
    if (window.console) console.info('Pendientes (TODO):\n- ' + C.pendientes.join('\n- '));
  }

  /* ================= Programa ================= */
  var lista = $('#lista-programa');
  var programaSorpresa = !C.programa.length;
  if (programaSorpresa) {
    $('#linea-tiempo').hidden = true;
    $('#programa-sorpresa').hidden = false;
    $('#sorpresa-titulo').textContent = (C.programaSorpresa && C.programaSorpresa.titulo) || '¡Es una sorpresa!';
    $('#sorpresa-texto').textContent = (C.programaSorpresa && C.programaSorpresa.texto) || '';
  }
  C.programa.forEach(function (a) {
    var li = document.createElement('li');
    li.className = 'acto';
    li.innerHTML = '<time class="acto__hora"></time><span class="acto__rombo" aria-hidden="true"></span><span class="acto__nombre"></span>';
    li.querySelector('time').textContent = a.hora;
    li.querySelector('time').setAttribute('datetime', a.hora);
    li.querySelector('.acto__nombre').textContent = a.acto;
    lista.appendChild(li);
  });

  /* ================= Música ================= */
  var musica = null, btnMusica = $('#btn-musica'), pausadaPorOcultar = false;
  if (C.musica && C.musica.archivo) {
    musica = new Audio();
    musica.src = C.musica.archivo;
    musica.loop = true;
    musica.preload = 'none';
    musica.addEventListener('play', function () { estadoMusica(true); });
    musica.addEventListener('pause', function () { estadoMusica(false); });
    btnMusica.addEventListener('click', function () {
      if (musica.paused) { guardar('localStorage', CLAVE_MUSICA, 'on'); reproducir(); }
      else { guardar('localStorage', CLAVE_MUSICA, 'off'); musica.pause(); }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (!musica.paused) { pausadaPorOcultar = true; musica.pause(); }
      } else if (pausadaPorOcultar) {
        pausadaPorOcultar = false; reproducir();
      }
    });
  }
  function estadoMusica(sonando) {
    btnMusica.setAttribute('aria-pressed', sonando ? 'true' : 'false');
    btnMusica.setAttribute('aria-label', sonando ? 'Pausar la música' : 'Reproducir la música');
  }
  function reproducir() {
    if (!musica) return;
    var p = musica.play();
    if (p && p.catch) p.catch(function () { estadoMusica(false); });
  }
  function mostrarBotonMusica(conGesto) {
    if (!musica) return;
    btnMusica.hidden = false;
    estadoMusica(false);
    // Debe llamarse dentro del gesto del usuario: iOS bloquea el audio sin él.
    if (conGesto && leer('localStorage', CLAVE_MUSICA) !== 'off') reproducir();
  }

  /* ================= A. Apertura ================= */
  var intro = $('#intro'), video = $('#intro-video'), hoja = $('.hoja');
  var btnAbrir = $('#btn-abrir'), btnSaltar = $('#btn-saltar'), abierto = $('#intro-abierto');
  var empezado = false, cerrando = false, enFallback = false, videoFallido = false, temporizador = null;

  // Prueba manual del fallback: ?fallo-video
  if (/[?&]fallo-video\b/.test(location.search)) {
    $$('source', video).forEach(function (s) { s.src = 'assets/video/no-existe.mp4'; });
    video.load();
  }

  function cargarAbierto() {
    if (!abierto.src) { abierto.srcset = abierto.getAttribute('data-srcset'); abierto.src = abierto.getAttribute('data-src'); }
  }

  function terminarIntro() {
    intro.remove();
    doc.classList.remove('intro-activa');
    hoja.inert = false;
    window.scrollTo(0, 0);
    if (ST) ST.refresh();
    entradaPortada();
    var h = $('#titulo-portada');
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }

  function cerrarIntro(duracion) {
    if (cerrando) return;
    cerrando = true;
    clearTimeout(temporizador);
    guardar('sessionStorage', CLAVE_ABIERTA, '1');
    if (gsap) gsap.to(intro, { opacity: 0, duration: duracion, ease: 'power1.inOut', onComplete: terminarIntro });
    else { intro.style.transition = 'opacity ' + duracion + 's'; intro.style.opacity = 0; setTimeout(terminarIntro, duracion * 1000); }
  }

  function fallback() {
    if (enFallback || cerrando) return;
    enFallback = true;
    clearTimeout(temporizador);
    try { video.pause(); } catch (e) { /* nada */ }
    video.classList.remove('lista');
    video.style.display = 'none';
    cargarAbierto();
    var tl = gsap.timeline();
    tl.fromTo(abierto, { opacity: 0, scale: 1.015 }, { opacity: 1, scale: 1, duration: 1.8, ease: 'power2.inOut' })
      .to({}, { duration: 0.7 })
      .add(function () { cerrarIntro(0.8); });
  }

  function vigilarFinal() {
    if (cerrando || enFallback) return;
    var d = video.duration;
    if (d && isFinite(d) && video.currentTime >= d - 0.8) { cerrarIntro(0.8); return; }
    requestAnimationFrame(vigilarFinal);
  }

  function abrir() {
    if (empezado) return;
    empezado = true;
    intro.classList.add('abriendo');
    mostrarBotonMusica(true);
    if (REDUCIR) { cerrarIntro(0.8); return; }
    if (videoFallido || video.networkState === 3 /* NETWORK_NO_SOURCE */) { fallback(); return; }
    temporizador = setTimeout(fallback, 4000);
    video.addEventListener('playing', function () {
      if (enFallback) return;
      clearTimeout(temporizador);
      video.classList.add('lista');
      requestAnimationFrame(vigilarFinal);
    }, { once: true });
    video.addEventListener('ended', function () { cerrarIntro(0.4); });
    video.addEventListener('error', fallback, true);
    var p = video.play();
    if (p && p.catch) p.catch(fallback);
  }

  function saltar() {
    if (!empezado) mostrarBotonMusica(true);
    empezado = true;
    clearTimeout(temporizador);
    try { video.pause(); } catch (e) { /* nada */ }
    intro.classList.add('abriendo');
    cerrarIntro(0.5);
  }

  if (doc.classList.contains('ya-abierta')) {
    // Ya se abrió en esta sesión: sin apertura, música en pausa hasta que la active.
    intro.remove();
    doc.classList.remove('intro-activa');
    mostrarBotonMusica(false);
    requestAnimationFrame(entradaPortada);
  } else {
    hoja.inert = true;
    if (REDUCIR) { video.removeAttribute('preload'); $$('source', video).forEach(function (s) { s.remove(); }); }
    else {
      // Una fuente que falla (404, códec) no dispara "error" en <video>, sino en la última <source>.
      var fuentes = $$('source', video);
      fuentes[fuentes.length - 1].addEventListener('error', function () { videoFallido = true; if (empezado) fallback(); });
      // Precarga el sobre abierto cuando el navegador quede libre, por si hace falta el fallback.
      setTimeout(cargarAbierto, 2500);
    }
    btnAbrir.addEventListener('click', abrir);
    btnSaltar.addEventListener('click', saltar);
  }

  $('#btn-repetir').addEventListener('click', function () {
    borrar('sessionStorage', CLAVE_ABIERTA);
    window.scrollTo(0, 0);
    location.reload();
  });

  /* ================= B. Portada ================= */
  var portadaAnimada = false;
  function entradaPortada() {
    if (portadaAnimada) return;
    portadaAnimada = true;
    var els = $$('[data-anim="portada"]');
    if (REDUCIR || !gsap) { els.forEach(function (e) { e.style.opacity = 1; }); return; }
    gsap.fromTo(els, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out', stagger: 0.16 });
    iniciarPetalos();
  }

  function iniciarPetalos() {
    var canvas = $('#petalos');
    if (!canvas || REDUCIR) return;
    var ctx = canvas.getContext('2d');
    var modesto = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ||
      (navigator.connection && navigator.connection.saveData);
    var total = modesto ? 15 : 22;
    var imgs = [1, 2, 3, 4].map(function (i) { var im = new Image(); im.src = 'assets/img/petalo-' + i + '.webp'; return im; });
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), parts = [], activo = false, ultimo = 0;
    function medir() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function nueva(arriba) {
      return {
        x: Math.random() * W, y: arriba ? -20 - Math.random() * H * 0.3 : Math.random() * H,
        t: 9 + Math.random() * 10, vy: 9 + Math.random() * 14, fase: Math.random() * 6.28,
        amp: 10 + Math.random() * 18, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.9,
        img: imgs[(Math.random() * 4) | 0], a: 0.55 + Math.random() * 0.4,
      };
    }
    medir();
    for (var i = 0; i < total; i++) parts.push(nueva(false));
    function cuadro(ts) {
      if (!activo) return;
      var dt = Math.min(0.05, (ts - (ultimo || ts)) / 1000); ultimo = ts;
      ctx.clearRect(0, 0, W, H);
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k];
        p.y += p.vy * dt; p.fase += dt * 0.8; p.rot += p.vr * dt;
        var x = p.x + Math.sin(p.fase) * p.amp;
        if (p.y > H + 20) parts[k] = nueva(true);
        if (!p.img.complete || !p.img.naturalWidth) continue;
        var h = p.t * p.img.naturalHeight / p.img.naturalWidth;
        ctx.save(); ctx.globalAlpha = p.a; ctx.translate(x, p.y); ctx.rotate(p.rot);
        ctx.drawImage(p.img, -p.t / 2, -h / 2, p.t, h); ctx.restore();
      }
      requestAnimationFrame(cuadro);
    }
    function arrancar(si) {
      if (si && !activo && !document.hidden) { activo = true; ultimo = 0; requestAnimationFrame(cuadro); }
      else if (!si) activo = false;
    }
    var visible = true;
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; arrancar(visible); }).observe($('#portada'));
    document.addEventListener('visibilitychange', function () { arrancar(visible && !document.hidden); });
    window.addEventListener('resize', medir);
    arrancar(true);
  }

  /* ================= Código de vestimenta ================= */
  (function () {
    var V = C.vestimenta, ul = $('#vestimenta-colores');
    if (!V) { $('#vestimenta').hidden = true; return; }
    (V.coloresAEvitar || []).forEach(function (c) {
      var li = document.createElement('li');
      var m = document.createElement('span');
      m.className = 'muestra'; m.style.background = c.color; m.setAttribute('aria-hidden', 'true');
      var t = document.createElement('span'); t.textContent = c.nombre;
      li.appendChild(m); li.appendChild(t); ul.appendChild(li);
    });
    if (!ul.children.length) $('.vestimenta__texto').hidden = true;
    var cj = C.vestimenta && C.vestimenta.consejo;
    if (cj && cj.texto) {
      $('#consejo-titulo').textContent = cj.titulo || '';
      $('#consejo-texto').textContent = cj.texto;
    } else { $('#vestimenta-consejo').hidden = true; }
  })();

  /* ================= Fotos de la pareja ================= */
  (function () {
    var pista = $('#fotos-pista'), puntos = $('#fotos-puntos');
    var fotos = C.fotos || [];
    if (!fotos.length) { $('#fotos').hidden = true; return; }
    fotos.forEach(function (f, i) {
      var fig = document.createElement('figure');
      fig.className = 'fotos__foto';
      fig.setAttribute('aria-label', 'Foto ' + (i + 1) + ' de ' + fotos.length);
      var img = document.createElement('img');
      img.src = f.src; if (f.srcset) { img.srcset = f.srcset; img.sizes = '330px'; }
      img.alt = f.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
      fig.appendChild(img); pista.appendChild(fig);
    });
    if (fotos.length < 2) { pista.removeAttribute('tabindex'); return; }
    var bots = fotos.map(function (f, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Ver foto ' + (i + 1));
      b.addEventListener('click', function () { ir(i); });
      puntos.appendChild(b); return b;
    });
    function ir(i) { pista.scrollTo({ left: i * pista.clientWidth, behavior: REDUCIR ? 'auto' : 'smooth' }); }
    function actual() { return Math.round(pista.scrollLeft / pista.clientWidth); }
    function marcar() { var k = actual(); bots.forEach(function (b, i) { b.setAttribute('aria-current', i === k ? 'true' : 'false'); }); }
    pista.addEventListener('scroll', function () { requestAnimationFrame(marcar); }, { passive: true });
    pista.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(Math.min(fotos.length - 1, actual() + 1)); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(Math.max(0, actual() - 1)); }
    });
    marcar();
  })();

  /* ================= Regalo ================= */
  (function () {
    var R = C.regalo, dl = $('#regalo-datos'), estadoR = $('#regalo-estado');
    if (!R || !R.datos || !R.datos.length) { $('#regalo').hidden = true; return; }
    function copiar(texto, boton) {
      function hecho(ok) {
        estadoR.textContent = ok ? 'Copiado: ' + texto : 'No se pudo copiar automáticamente; mantén pulsado el número para copiarlo.';
        if (ok) { boton.textContent = 'Copiado'; setTimeout(function () { boton.textContent = 'Copiar'; }, 2000); }
      }
      function aMano() {
        var t = document.createElement('textarea');
        t.value = texto; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        t.remove(); hecho(ok);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(function () { hecho(true); }, aMano);
      else aMano();
    }
    R.datos.forEach(function (d) {
      var fila = document.createElement('div'); fila.className = 'regalo__fila';
      var dt = document.createElement('dt'); dt.textContent = d.etiqueta;
      var dd = document.createElement('dd'); dd.textContent = d.valor;
      fila.appendChild(dt); fila.appendChild(dd);
      if (d.copiar) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'copiar'; b.textContent = 'Copiar';
        b.setAttribute('aria-label', 'Copiar ' + d.etiqueta.toLowerCase());
        b.addEventListener('click', function () { copiar(d.valor, b); });
        fila.appendChild(b);
      }
      dl.appendChild(fila);
    });
  })();

  /* ================= E. Cuenta atrás ================= */
  var nums = {};
  $$('.cuenta__num').forEach(function (el) { nums[el.getAttribute('data-u')] = el; });
  var lectores = $('#cuenta-lectores'), ultimoMinuto = -1;

  function pintarUnidad(el, texto) {
    var ds = $$('.digito', el);
    while (ds.length < texto.length) {
      var d = document.createElement('span'); d.className = 'digito'; d.innerHTML = '<span></span>';
      el.insertBefore(d, el.firstChild); ds.unshift(d);
    }
    while (ds.length > texto.length) { el.removeChild(ds.shift()); }
    ds.forEach(function (d, i) {
      var actual = d.lastElementChild, c = texto.charAt(i);
      if (actual.textContent === c) return;
      if (!actual.textContent || REDUCIR || !d.animate) { actual.textContent = c; return; }
      var nuevo = document.createElement('span'); nuevo.textContent = c; d.appendChild(nuevo);
      var o = { duration: 260, easing: 'cubic-bezier(.3,.7,.3,1)' };
      actual.animate([{ transform: 'translateY(0)', opacity: 1, filter: 'blur(0)' },
        { transform: 'translateY(-55%)', opacity: 0, filter: 'blur(2px)' }], o).onfinish = function () { actual.remove(); };
      nuevo.animate([{ transform: 'translateY(55%)', opacity: 0, filter: 'blur(2px)' },
        { transform: 'translateY(0)', opacity: 1, filter: 'blur(0)' }], o);
    });
  }

  function dos(n) { return n < 10 ? '0' + n : String(n); }

  function tic() {
    var ahora = Date.now();
    var resto = INICIO.getTime() - ahora;
    if (resto <= 0) {
      var msg = $('#cuenta-mensaje');
      $('#cuenta-atras').hidden = true;
      msg.hidden = false;
      var despues = diaLocal(new Date(ahora)) > diaLocal(INICIO) && ahora > FIN.getTime();
      msg.textContent = despues
        ? (primera ? '¡Gracias por celebrar con nosotros!' : '¡Gracias por celebrar con ellos!')
        : '¡Hoy es el gran día!';
      $('#titulo-cuenta').hidden = true;
      setTimeout(tic, 60000);
      return;
    }
    var s = Math.floor(resto / 1000);
    var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sg = s % 60;
    pintarUnidad(nums.d, dos(d)); pintarUnidad(nums.h, dos(h)); pintarUnidad(nums.m, dos(m)); pintarUnidad(nums.s, dos(sg));
    if (m !== ultimoMinuto) { // texto para lectores de pantalla, sin anunciar cada segundo
      ultimoMinuto = m;
      lectores.textContent = 'Faltan ' + d + ' días, ' + h + ' horas y ' + m + ' minutos.';
    }
    setTimeout(tic, 1000 - (Date.now() % 1000) + 8);
  }
  tic();

  /* ================= Animaciones de scroll ================= */
  var linea = $('#linea-tiempo'), rosa = $('#rosa');
  var pos = { y0: 0, y1: 0 };
  function medirPrograma() {
    var rombos = $$('.acto__rombo', linea);
    if (!rombos.length) return;
    var base = linea.getBoundingClientRect().top;
    var centro = function (el) { var r = el.getBoundingClientRect(); return r.top + r.height / 2 - base; };
    pos.y0 = centro(rombos[0]); pos.y1 = centro(rombos[rombos.length - 1]);
    linea.style.setProperty('--linea-ini', (pos.y0 - 14) + 'px');
    linea.style.setProperty('--linea-alto', (pos.y1 - pos.y0 + 28) + 'px');
  }
  medirPrograma();

  if (programaSorpresa) {
    // Sin actos: no hay rosa que recorra la línea.
  } else if (REDUCIR || !gsap || !ST) {
    var fijarRosa = function () { medirPrograma(); rosa.style.transform = 'translateY(' + pos.y0 + 'px)'; };
    fijarRosa();
    window.addEventListener('resize', fijarRosa);
    if (document.fonts) document.fonts.ready.then(fijarRosa);
  } else {
    ST.addEventListener('refreshInit', medirPrograma);
    gsap.fromTo(rosa, { y: function () { return pos.y0; }, rotation: -10 }, {
      y: function () { return pos.y1; }, rotation: 12, ease: 'none',
      scrollTrigger: { trigger: linea, start: 'top 70%', end: 'bottom 45%', scrub: 0.4, invalidateOnRefresh: true },
    });
  }

  if (!REDUCIR && gsap && ST) {

    // Apariciones en cascada (opacidad + 20 px)
    $$('.seccion').forEach(function (sec) {
      var els = $$('[data-reveal]', sec);
      if (!els.length) return;
      gsap.fromTo(els, { opacity: 0, y: 20 }, {
        opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', stagger: 0.12,
        scrollTrigger: { trigger: sec, start: 'top 78%', once: true },
      });
    });

    // Parallax leve de la guirnalda
    gsap.fromTo('.invitacion__flores', { yPercent: -4 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.invitacion', start: 'top bottom', end: 'bottom top', scrub: true },
    });

    // Pétalos dorados de Ubicación: parallax + balanceo
    $$('.petalo-deco').forEach(function (p, i) {
      gsap.fromTo(p, { y: 30 + i * 12 }, {
        y: -40 - i * 18, ease: 'none',
        scrollTrigger: { trigger: '#ubicacion', start: 'top bottom', end: 'bottom top', scrub: true },
      });
      gsap.fromTo(p, { rotation: -8 + i * 5 }, { rotation: 8 + i * 5, duration: 2.6 + i * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    });

    // Ilustración del lugar que sube desde abajo
    gsap.fromTo('#img-lugar', { y: 70, opacity: 0 }, {
      y: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: '.ubicacion__ilustracion', start: 'top 98%', end: 'top 55%', scrub: true },
    });

    // Recalcular al cambiar tamaño, al plegarse la barra del navegador y al cargar fuentes o imágenes.
    var espera;
    var refrescar = function () { clearTimeout(espera); espera = setTimeout(function () { ST.refresh(); }, 150); };
    if (window.visualViewport) window.visualViewport.addEventListener('resize', refrescar);
    if (document.fonts) document.fonts.ready.then(refrescar);
    if (window.ResizeObserver) new ResizeObserver(refrescar).observe(hoja);
  }

  /* ================= H. Confirmación y canción (vía WhatsApp) ================= */
  // Los botones de envío son enlaces reales (<a href>), que funcionan en móviles y en visores
  // que bloquean window.open. Su href se recalcula con cada cambio del formulario.
  var contactos = (C.asistencia.contactos || []).map(function (c) {
    return { nombre: c.nombre, numero: String(c.whatsapp || '').replace(/\D/g, '') };
  }).filter(function (c) { return c.numero; });
  var demo = !contactos.length;
  if (demo) $('#aviso-demo').hidden = false;

  function prepararEnvio(form, estado, validar, componer) {
    var caja = $('[data-envio]', form);
    var lista = demo ? [{ nombre: 'WhatsApp', numero: '' }] : contactos;
    var enlaces = lista.map(function (c) {
      var a = document.createElement('a');
      a.className = 'boton';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = c.nombre;
      a.href = '#';
      a.addEventListener('click', function (e) {
        estado.className = 'estado'; estado.textContent = '';
        if (!validar()) { e.preventDefault(); return; }
        if (demo) {
          e.preventDefault();
          estado.textContent = 'Todo está correcto, pero esto es una demostración: no se ha enviado nada porque falta configurar el número de WhatsApp.';
          return;
        }
        a.href = 'https://wa.me/' + c.numero + '?text=' + encodeURIComponent(componer());
        estado.className = 'estado ok';
        estado.textContent = '¡Gracias! Se abrió WhatsApp con tu mensaje para ' + c.nombre + ': solo falta tocar Enviar.';
      });
      caja.appendChild(a);
      return { a: a, c: c };
    });
    function actualizar() {
      if (demo) return;
      var texto = componer();
      enlaces.forEach(function (x) { x.a.href = 'https://wa.me/' + x.c.numero + '?text=' + encodeURIComponent(texto); });
    }
    // Al corregir un campo, su mensaje de error desaparece.
    function limpiar(e) {
      var t = e.target, id = t.getAttribute('aria-describedby');
      if (t.type === 'radio') {
        id = 'e-' + t.name;
        $$('input[name="' + t.name + '"]', form).forEach(function (r) { r.setAttribute('aria-invalid', 'false'); });
      } else if (id) t.setAttribute('aria-invalid', 'false');
      var el = id && document.getElementById(id);
      if (el) el.textContent = '';
    }
    form.addEventListener('input', limpiar);
    form.addEventListener('change', limpiar);
    form.addEventListener('input', actualizar);
    form.addEventListener('change', actualizar);
    form.addEventListener('submit', function (e) { e.preventDefault(); if (enlaces[0]) enlaces[0].a.click(); });
    actualizar();
    return actualizar;
  }

  function error(id, input, texto) {
    $('#' + id).textContent = texto;
    if (input) input.setAttribute('aria-invalid', texto ? 'true' : 'false');
    return !texto;
  }

  var form = $('#form-asistencia');
  var campoAcomp = $('#campo-acomp');
  form.addEventListener('change', function (e) {
    if (e.target.name === 'asiste') campoAcomp.hidden = e.target.value !== 'si';
  });
  function datosAsistencia() {
    return {
      nombre: form.nombre.value.trim(),
      asiste: (form.querySelector('input[name=asiste]:checked') || {}).value,
      acomp: form.acompanantes.value.split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(Boolean),
    };
  }
  var inputCancion = $('#f-cancion'), eco = $('#cancion-eco');
  function pintarEco() {
    var v = inputCancion.value.trim();
    eco.textContent = '';
    if (v) { eco.textContent = 'Tu canción: «' + v + '»'; return; }
    var a = document.createElement('a');
    a.href = '#cancion'; a.textContent = 'Elige tu canción en la playlist';
    eco.appendChild(document.createTextNode('¿Ya tienes tu canción? ')); eco.appendChild(a);
  }
  var actualizarAsistencia = prepararEnvio(form, $('#estado-envio'), function () {
    var d = datosAsistencia(), ok = true;
    ok = error('e-nombre', form.nombre, d.nombre.length < 2 ? 'Escribe tu nombre y apellido.' : '') && ok;
    ok = error('e-asiste', null, d.asiste ? '' : 'Elige si vas a venir.') && ok;
    $$('input[name=asiste]', form).forEach(function (r) { r.setAttribute('aria-invalid', d.asiste ? 'false' : 'true'); });
    if (!ok) { var inv = form.querySelector('[aria-invalid=true]'); if (inv) inv.focus(); }
    return ok;
  }, function () {
    var d = datosAsistencia();
    var lineas = [
      '¡Hola! Soy ' + (d.nombre || '…') + '.',
      d.asiste === 'no'
        ? 'Lamentablemente no podré asistir a la boda de ' + n1 + ' & ' + n2 + ' (' + campos.fechaCorta + ').'
        : 'Confirmo mi asistencia a la boda de ' + n1 + ' & ' + n2 + ' (' + campos.fechaCorta + ').',
    ];
    if (d.asiste !== 'no') lineas.push(d.acomp.length ? 'Acompañantes: ' + d.acomp.join(', ') + '.' : 'Sin acompañantes.');
    if (form.alergias.value.trim()) lineas.push('Alergias o restricciones: ' + form.alergias.value.trim() + '.');
    if (inputCancion.value.trim()) lineas.push('Canción que no puede faltar: ' + inputCancion.value.trim() + '.');
    return lineas.join('\n');
  });
  // El campo de la canción está en la sección Playlist, asociado al formulario con form="form-asistencia".
  inputCancion.addEventListener('input', function () { pintarEco(); actualizarAsistencia(); });
  pintarEco();

  /* ================= Calendario (.ics) ================= */
  function utc(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function esc(s) { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  var btnCal = $('#btn-calendario');
  if (C.calendario) btnCal.hidden = false;
  btnCal.addEventListener('click', function () {
    var programa = C.programa.map(function (a) { return a.hora + ' ' + a.acto; }).join('\n');
    var ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitacion de boda//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:boda-' + utc(INICIO) + '@invitacion',
      'DTSTAMP:' + utc(new Date()),
      'DTSTART:' + utc(INICIO),
      'DTEND:' + utc(FIN),
      'SUMMARY:' + esc('Boda de ' + n1 + ' & ' + n2),
      'LOCATION:' + esc([C.lugares[0].nombre, C.lugares[0].direccion, C.lugares[0].ciudad].filter(Boolean).join(', ')),
      'DESCRIPTION:' + esc(C.lugares.map(function (l, i) { return l.momento + (l.hora && i ? ' ' + l.hora : '') + ': ' + l.nombre + ' — ' + l.mapa; }).join('\n') + (programa ? '\n\n' + programa : '')),
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('Mañana es la boda de ' + n1 + ' & ' + n2), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'boda.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  });
})();
