// Pruebas automáticas: node pruebas/probar.js <url-base> <carpeta-capturas>
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://localhost:8080/';
const out = process.argv[3] || 'capturas';
require('fs').mkdirSync(out, { recursive: true });
const res = [];
const ok = (c, m) => { res.push((c ? 'OK   ' : 'FALLO') + ' ' + m); };

async function pagina(b, vp, opts = {}) {
  const ctx = await b.newContext({ permissions: ['clipboard-read', 'clipboard-write'], viewport: vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.errores = []; p.fallidas = []; p.externas = [];
  p.on('console', (m) => { if (m.type() === 'error') p.errores.push(m.text()); });
  p.on('pageerror', (e) => p.errores.push(e.message));
  p.on('requestfailed', (r) => { if (!r.url().includes('no-existe')) p.fallidas.push(r.url()); });
  p.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('no-existe')) p.fallidas.push(r.status() + ' ' + r.url()); });
  p.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) p.externas.push(r.url()); });
  return p;
}

async function rosaVsRombos(p) {
  return p.evaluate(() => {
    const r = document.querySelector('#rosa').getBoundingClientRect();
    const rs = [...document.querySelectorAll('.acto__rombo')].map((e) => { const b = e.getBoundingClientRect(); return b.top + b.height / 2; });
    return { rosa: r.top + r.height / 2, primero: rs[0], ultimo: rs[rs.length - 1] };
  });
}
async function scrollA(p, y) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(900); }
async function extremosRosa(p, etiqueta) {
  const lim = await p.evaluate(() => { const t = ScrollTrigger.getAll().find((s) => s.trigger && s.trigger.id === 'linea-tiempo'); return { s: t.start, e: t.end }; });
  await scrollA(p, lim.s - 40); const a = await rosaVsRombos(p);
  await scrollA(p, lim.e + 40); const z = await rosaVsRombos(p);
  ok(Math.abs(a.rosa - a.primero) < 1.5, `${etiqueta}: rosa en primer rombo (Δ=${(a.rosa - a.primero).toFixed(2)}px)`);
  ok(Math.abs(z.rosa - z.ultimo) < 1.5, `${etiqueta}: rosa en último rombo (Δ=${(z.rosa - z.ultimo).toFixed(2)}px)`);
}

(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 740 }]) {
    const tag = vp.width + 'x' + vp.height;
    const p = await pagina(b, vp);
    await p.goto(base, { waitUntil: 'load' });
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/${tag}-00-sobre.png` });
    ok(await p.evaluate(() => document.documentElement.classList.contains('intro-activa') && getComputedStyle(document.body).overflow === 'hidden'), `${tag}: sin scroll durante la apertura`);
    await p.click('#btn-abrir');
    const t0 = Date.now();
    for (const t of [1.0, 2.2, 3.4, 4.8, 5.9, 6.9, 7.5]) {
      await p.waitForTimeout(Math.max(0, t * 1000 - (Date.now() - t0)));
      await p.screenshot({ path: `${out}/${tag}-01-apertura-${t.toFixed(1)}s.png` });
    }
    const usoVideo = await p.evaluate(() => { const v = document.querySelector('#intro-video'); return v ? { src: v.currentSrc, t: v.currentTime } : 'retirado'; });
    await p.waitForFunction(() => !document.querySelector('#intro'), null, { timeout: 8000 }).catch(() => {});
    ok(await p.evaluate(() => !document.querySelector('#intro') && !document.documentElement.classList.contains('intro-activa')), `${tag}: vídeo retirado y scroll activo (${JSON.stringify(usoVideo)})`);
    await p.waitForTimeout(1800);
    await p.screenshot({ path: `${out}/${tag}-02-portada.png` });
    ok(await p.evaluate(() => sessionStorage.getItem('boda-abierta') === '1'), `${tag}: sessionStorage recuerda la apertura`);
    ok(await p.evaluate(() => !document.querySelector('#btn-musica').hidden), `${tag}: botón de música visible tras abrir`);

    // Secciones
    const secciones = ['invitacion', 'cuenta', 'programa', 'ubicacion', 'vestimenta', 'cancion', 'asistencia', 'regalo', 'cierre'];
    let i = 3;
    for (const s of secciones) {
      await p.evaluate((s) => document.getElementById(s).scrollIntoView({ block: 'start' }), s);
      await p.waitForTimeout(1300);
      await p.screenshot({ path: `${out}/${tag}-0${i++}-${s}.png` });
    }
    await p.screenshot({ path: `${out}/${tag}-99-pagina-completa.png`, fullPage: true });

    // Cuenta atrás vs cálculo independiente
    const cd = await p.evaluate(() => {
      const leer = (u) => [...document.querySelectorAll(`.cuenta__num[data-u="${u}"] .digito`)].map((d) => d.lastElementChild.textContent).join('');
      return { d: +leer('d'), h: +leer('h'), m: +leer('m'), s: +leer('s'), ahora: Date.now() };
    });
    const objetivo = Date.UTC(2027, 1, 19, 18, 0, 0); // 15:00 en Montevideo (UTC-3), calculado aparte
    const resto = Math.floor((objetivo - cd.ahora) / 1000);
    const esperado = { d: Math.floor(resto / 86400), h: Math.floor(resto % 86400 / 3600), m: Math.floor(resto % 3600 / 60) };
    const segsMostrados = cd.d * 86400 + cd.h * 3600 + cd.m * 60 + cd.s;
    ok(Math.abs(segsMostrados - resto) <= 1, `${tag}: cuenta atrás ${cd.d}d ${cd.h}h ${cd.m}m ${cd.s}s = cálculo independiente ${esperado.d}d ${esperado.h}h ${esperado.m}m (Δ ${segsMostrados - resto}s)`);

    // Programa sorpresa (sin actos)
    const sorp = await p.evaluate(() => [document.querySelector('#linea-tiempo').hidden, document.querySelector('#sorpresa-titulo').textContent]);
    ok(sorp[0] && sorp[1] === '¡Es una sorpresa!', `${tag}: programa en modo sorpresa (${sorp[1]})`);
    if (false) await extremosRosa(p, tag);
    await p.setViewportSize({ width: vp.width === 390 ? 430 : 375, height: 700 });
    await p.waitForTimeout(800);
    if (false) await extremosRosa(p, tag + ' tras cambiar tamaño');
    await p.setViewportSize(vp);
    await p.waitForTimeout(600);

    // Fecha coherente y sin inglés
    const texto = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    ok(texto.includes('19.02.27') && /Viernes · 19 de febrero de 2027/i.test(texto) && /Ceremonia civil · 15:00/i.test(texto) && /Celebración · 16:30/i.test(texto), `${tag}: fecha coherente (19.02.27 / viernes 19 de febrero de 2027 / civil 15:00 / celebración 16:30)`);
    const ingles = texto.replace(/Marc Anthony|Vivir mi vida/g, '').match(/\b(the|and|days|hours|minutes|seconds|schedule|location|skip|open|submit|loading|wedding)\b/gi);
    ok(!ingles, `${tag}: sin texto en inglés ${ingles ? JSON.stringify(ingles) : ''}`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${tag}: sin desbordamiento horizontal`);

    // Formulario de asistencia: validación y enlaces de WhatsApp
    await p.evaluate(() => document.getElementById('asistencia').scrollIntoView());
    const botones = await p.$$eval('#form-asistencia [data-envio] a', (as) => as.map((a) => a.textContent));
    ok(botones.join('|') === 'Alyah|Lautaro', `${tag}: botones de envío a ${botones.join(' y ')}`);
    await p.click('#form-asistencia [data-envio] a >> nth=0');
    const errs = await p.evaluate(() => [document.querySelector('#e-nombre').textContent, document.querySelector('#e-asiste').textContent]);
    ok(errs[0] && errs[1], `${tag}: validación (${errs.join(' / ')})`);
    await p.fill('#f-nombre', 'Prueba Ñúñez');
    await p.check('input[name=asiste][value=si]');
    await p.fill('#f-acomp', 'María López\nJosé Núñez');
    const restos = await p.evaluate(() => document.querySelector('#e-nombre').textContent + document.querySelector('#e-asiste').textContent);
    ok(!restos, `${tag}: los errores desaparecen al corregir`);
    const hrefs = await p.$$eval('#form-asistencia [data-envio] a', (as) => as.map((a) => a.href));
    const txt = decodeURIComponent(hrefs[0].split('?text=')[1] || '');
    ok(hrefs[0].startsWith('https://wa.me/59891714657?text=') && hrefs[1].startsWith('https://wa.me/59891737033?text=') &&
      /Soy Prueba Ñúñez/.test(txt) && /Confirmo mi asistencia/.test(txt) && /Acompañantes: María López, José Núñez\./.test(txt),
      `${tag}: enlaces de WhatsApp correctos ("${txt.replace(/\n/g, ' / ')}")`);
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${out}/${tag}-10-formulario.png` });

    // Canción: se escribe en la playlist y viaja con la confirmación
    await p.evaluate(() => document.getElementById('cancion').scrollIntoView());
    await p.fill('#f-cancion', 'Vivir mi vida - Marc Anthony');
    const hc = await p.$eval('#form-asistencia [data-envio] a >> nth=1', (a) => a.href);
    const tc = decodeURIComponent(hc.split('?text=')[1] || '');
    ok(hc.startsWith('https://wa.me/59891737033') && /Canción que no puede faltar: Vivir mi vida - Marc Anthony\./.test(tc), `${tag}: la canción va en la confirmación ("${tc.split('\n').pop()}")`);
    ok(/«Vivir mi vida - Marc Anthony»/.test(await p.textContent('#cancion-eco')), `${tag}: el formulario muestra la canción elegida`);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${tag}-11-cancion.png` });

    // Regalo: copiar número de cuenta
    await p.evaluate(() => document.getElementById('regalo').scrollIntoView());
    await p.waitForTimeout(900);
    await p.click('#regalo-datos .copiar >> nth=0');
    await p.waitForTimeout(300);
    const copiado = await p.evaluate(() => navigator.clipboard.readText());
    ok(copiado === '110436494-00002', `${tag}: «Copiar» copia la cuenta (${copiado})`);
    await p.screenshot({ path: `${out}/${tag}-12-regalo.png` });

    // Código de vestimenta
    const vest = await p.evaluate(() => document.querySelector('#titulo-vestimenta').textContent + ' | ' + [...document.querySelectorAll('#vestimenta-colores li')].map((l) => l.textContent).join(', '));
    ok(vest === 'Formal elegante | Azul marino, Rosado pastel, Blanco', `${tag}: código de vestimenta (${vest})`);
    ok(await p.evaluate(() => { const c = document.querySelector('#vestimenta-consejo'); return !c.hidden && /segundo par de calzado/.test(c.textContent) && c.getBoundingClientRect().height > 60; }), `${tag}: consejo del calzado visible`);

    // Fotos: sin fotos configuradas, la sección no se muestra
    ok(await p.evaluate(() => document.querySelector('#fotos').hidden && document.querySelector('#fotos').getBoundingClientRect().height === 0), `${tag}: sección de fotos oculta`);

    ok(await p.evaluate(() => getComputedStyle(document.querySelector('#btn-calendario')).display === 'none'), `${tag}: botón de calendario oculto`);

    ok(p.errores.length === 0, `${tag}: consola sin errores ${JSON.stringify(p.errores)}`);
    ok(p.fallidas.length === 0, `${tag}: todos los recursos cargan ${JSON.stringify(p.fallidas)}`);
    ok(p.externas.length === 0, `${tag}: nada se carga fuera del proyecto ${JSON.stringify(p.externas)}`);
    await p.context().close();
  }

  // Saltar
  {
    const p = await pagina(b, { width: 390, height: 844 });
    await p.goto(base); await p.waitForTimeout(500);
    await p.click('#btn-saltar');
    await p.waitForTimeout(1200);
    ok(await p.evaluate(() => !document.querySelector('#intro')), 'Saltar: cierra la apertura');
    await p.screenshot({ path: `${out}/saltar.png` });
    // Volver a ver la apertura
    await p.evaluate(() => document.getElementById('cierre').scrollIntoView());
    await p.click('#btn-repetir'); await p.waitForLoadState('load'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => !!document.querySelector('#intro') && window.scrollY === 0), 'Ver de nuevo la apertura: vuelve a mostrar el sobre');
    // Recarga sin borrar: no repite la apertura
    await p.click('#btn-saltar'); await p.waitForTimeout(900);
    await p.reload(); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !document.querySelector('#intro')), 'Recarga en la misma sesión: no repite la apertura');
    ok(p.errores.length === 0, 'Saltar: consola sin errores ' + JSON.stringify(p.errores));
    await p.context().close();
  }

  // Fallback forzando fallo del vídeo
  {
    const p = await pagina(b, { width: 390, height: 844 });
    await p.goto(base + '?fallo-video'); await p.waitForTimeout(500);
    await p.click('#btn-abrir');
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/fallback-1.2s.png` });
    const op = await p.evaluate(() => getComputedStyle(document.querySelector('#intro-abierto')).opacity);
    await p.waitForTimeout(4000);
    ok(+op > 0 && await p.evaluate(() => !document.querySelector('#intro')), `Fallback: fundido sobre cerrado → abierto → portada (opacidad intermedia ${(+op).toFixed(2)})`);
    await p.screenshot({ path: `${out}/fallback-final.png` });
    await p.context().close();
  }

  // Movimiento reducido
  {
    const p = await pagina(b, { width: 390, height: 844 }, { reduce: true });
    await p.goto(base); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.querySelectorAll('#intro-video source').length === 0), 'Movimiento reducido: sin vídeo');
    await p.click('#btn-abrir'); await p.waitForTimeout(1300);
    ok(await p.evaluate(() => !document.querySelector('#intro') && getComputedStyle(document.querySelector('#petalos')).display === 'none'), 'Movimiento reducido: fundido simple y sin pétalos');
    await p.evaluate(() => document.getElementById('programa').scrollIntoView()); await p.waitForTimeout(500);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector('.sorpresa__rosa')).animationName === 'none'), 'Movimiento reducido: rosa del programa sin balanceo');
    await p.screenshot({ path: `${out}/reducido-programa.png` });
    ok(p.errores.length === 0, 'Movimiento reducido: consola sin errores ' + JSON.stringify(p.errores));
    await p.context().close();
  }

  // Escritorio
  {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 820 } });
    const p = await ctx.newPage();
    await p.goto(base); await p.click('#btn-saltar'); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/escritorio.png` });
    await ctx.close();
  }
  await b.close();
  console.log(res.join('\n'));
  console.log(`\n${res.filter((r) => r.startsWith('OK')).length}/${res.length} comprobaciones correctas`);
})();
