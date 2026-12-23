// Regenera desde web/js/config.js: (1) las metaetiquetas Open Graph de index.html y (2) la imagen para compartir.
// Uso: node scripts/construir.mjs        (añade --sin-imagen para no regenerar compartir.jpg)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const web = path.join(raiz, 'web');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(web, 'js/config.js'), 'utf8'), ctx);
const C = ctx.window.BODA;

const tz = C.fecha.zonaHoraria;
const inicio = new Date(C.fecha.inicio);
const p = {};
new Intl.DateTimeFormat('es-ES', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  .formatToParts(inicio).forEach((x) => { p[x.type] = x.value; });
const c = {};
new Intl.DateTimeFormat('es-ES', { timeZone: tz, day: '2-digit', month: '2-digit', year: '2-digit' })
  .formatToParts(inicio).forEach((x) => { c[x.type] = x.value; });
const corta = `${c.day}.${c.month}.${c.year}`;
const larga = `${p.weekday.charAt(0).toUpperCase() + p.weekday.slice(1)}, ${p.day} de ${p.month} de ${p.year}`;
const pron = C.pareja.tratamiento === 'vosotros' ? 'os' : 'los';
const frase = C.pareja.voz === 'ellos' ? `${pron} invitan a celebrar con ellos` : `${pron} invitamos a celebrar con nosotros`;
const html = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const titulo = C.sitio.titulo || `${C.pareja.nombre1} & ${C.pareja.nombre2} · ${corta}`;
const desc = C.sitio.descripcion || `${C.pareja.nombre1} & ${C.pareja.nombre2} ${frase} este día tan especial. ${larga} · ${C.lugares[0].ciudad.split(',')[0]}.`;
const dominio = (C.sitio.dominio || '').replace(/\/$/, '');
const img = dominio ? `${dominio}/assets/img/compartir.jpg` : 'assets/img/compartir.jpg';

const bloque = `<!--OG:INICIO (generado por scripts/construir.mjs desde js/config.js; no editar a mano)-->
<title>${html(titulo)}</title>
<meta name="description" content="${html(desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${html(titulo)}">
<meta property="og:description" content="${html(desc)}">
${dominio ? `<meta property="og:url" content="${html(dominio)}/">\n` : '<!-- TODO: sin dominio. Define sitio.dominio en config.js y vuelve a ejecutar este script para poner la URL absoluta en og:image. -->\n'}<meta property="og:image" content="${html(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Sobre azul marino con sello rosado y dos cisnes formando un corazón">
<meta name="twitter:card" content="summary_large_image">
<!--OG:FIN-->`;

const indexPath = path.join(web, 'index.html');
const index = fs.readFileSync(indexPath, 'utf8').replace(/<!--OG:INICIO[\s\S]*?<!--OG:FIN-->/, bloque);
fs.writeFileSync(indexPath, index);
console.log('Open Graph actualizado:', titulo);

if (!process.argv.includes('--sin-imagen')) {
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const fuente = (f) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(web, 'assets/fonts', f)).toString('base64');
  const fondo = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(raiz, 'originales/social-base.jpg')).toString('base64');
  const pagina = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
    @font-face{font-family:P;src:url(${fuente('pinyon-script.woff2')})}
    @font-face{font-family:G;src:url(${fuente('cormorant-500.woff2')});font-weight:500}
    body{margin:0;width:1200px;height:630px;overflow:hidden;background:url(${fondo}) center/cover;color:#1B2A4A;font-family:G}
    .t{position:absolute;left:330px;right:330px;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    .t::before{content:"";position:absolute;inset:60px -40px;background:radial-gradient(closest-side,rgba(253,244,244,.85),rgba(253,244,244,0));z-index:-1}
    small{font-size:22px;letter-spacing:.32em;text-transform:uppercase}
    h1{font:400 92px/1 P;margin:18px 0 8px}
    p{font-size:30px;letter-spacing:.28em;margin:0}
  </style></head><body><div class="t"><small>Nuestra boda</small><h1>${html(C.pareja.nombre1)}<br><span style="font-size:58px">&amp;</span><br>${html(C.pareja.nombre2)}</h1><p>${corta}</p></div></body></html>`;
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await pg.setContent(pagina);
  await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: path.join(web, 'assets/img/compartir.jpg'), type: 'jpeg', quality: 84 });
  await b.close();
  console.log('Imagen para compartir: web/assets/img/compartir.jpg');
}
