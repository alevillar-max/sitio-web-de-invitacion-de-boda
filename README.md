# Invitación web · Alyah & Lautaro

Invitación de boda en HTML/CSS/JS sin framework, con GSAP + ScrollTrigger servidos en local.

## Estructura

```
web/                    ← la web que se publica (lo que va en el ZIP)
  index.html
  css/styles.css
  js/config.js          ← DATOS DE LA BODA (fuente única de verdad)
  js/app.js
  vendor/               ← gsap.min.js, ScrollTrigger.min.js (3.15.1)
  assets/img|video|audio|fonts
originales/             ← recursos originales generados con VAIC (no se publican)
scripts/
  procesar-imagenes.py  ← originales → WebP optimizados y recortados
  construir.mjs         ← regenera Open Graph e imagen para compartir desde config.js
  empaquetar.py         ← crea boda-para-subir.zip comprobando rutas
pruebas/probar.js       ← pruebas automáticas con Playwright
storyboard.html         ← storyboard aprobado
recursos-y-prompts.md   ← modelos, créditos y prompts de cada recurso
```

## Ejecutar en local

```bash
cd web
python3 -m http.server 8080
```

Abre http://localhost:8080. Usa un servidor y no `file://`, porque el vídeo y las fuentes lo necesitan.

- Para volver a ver la apertura, usa el enlace «Ver de nuevo la apertura» al final de la página o abre una pestaña nueva.
- Para probar el fallback sin vídeo, abre http://localhost:8080/?fallo-video

## Editar los datos

Todo está en `web/js/config.js`: nombres, tratamiento (`ustedes`/`vosotros`), voz (`nosotros`/`ellos`), fecha con desfase horario, lugar, programa, WhatsApp, fecha límite y música.

- **WhatsApp:** `asistencia.contactos` lista a quién llegan las confirmaciones y las canciones (ahora Alyah y Lautaro). El número va en formato internacional: 598 seguido del número sin el 0 inicial. Cada contacto aparece como un botón de envío. Si la lista queda vacía, los formularios funcionan en modo demostración y no envían nada.
- **Calendario:** el botón «Añadir al calendario» está desactivado (`calendario: false`). Pon `true` para mostrarlo.
- **Aviso de borrador:** la lista `pendientes` controla el aviso «Borrador» de la portada. Vacíala (`pendientes: []`) cuando todo esté completo.
- **Metadatos para compartir:** después de cambiar nombres, fecha o dominio, regenera los metadatos de WhatsApp y redes y la imagen para compartir:

```bash
node scripts/construir.mjs
```

Ese script necesita Playwright para generar la imagen. Si no lo tienes instalado, añade `--sin-imagen` y solo actualizará los metadatos.

## Sustituir recursos

1. Copia el nuevo original en `originales/` con el mismo nombre (por ejemplo `lugar.jpg`).
2. Ejecuta `python3 scripts/procesar-imagenes.py`. Necesita Pillow: `pip install pillow`.
3. Para el vídeo, sustituye `originales/video-sobre-original.mp4` y vuelve a codificarlo:

```bash
ffmpeg -i originales/video-sobre-original.mp4 -an -vf "scale=720:-2,format=yuv420p" -c:v libx264 -crf 21 -movflags +faststart web/assets/video/sobre.mp4
```

```bash
ffmpeg -i originales/video-sobre-original.mp4 -an -vf scale=720:-2 -c:v libvpx-vp9 -b:v 0 -crf 36 web/assets/video/sobre.webm
```

4. Para la música, reemplaza `web/assets/audio/musica.mp3`, o pon `musica: null` en la configuración para quitarla.

## Publicar

1. Genera el ZIP con `python3 scripts/empaquetar.py`. Comprueba que existen todos los archivos referenciados, respetando mayúsculas y minúsculas, y crea `boda-para-subir.zip` con la carpeta `boda/`.
2. Sube el **contenido** de `boda/` a cualquier hosting estático. Por ejemplo:
   - **Netlify Drop:** arrastra la carpeta `boda/` en app.netlify.com/drop.
   - Cloudflare Pages, GitHub Pages o el panel de tu hosting (subiendo a `public_html`).
3. Cuando sepas el dominio:
   1. Pon `sitio.dominio` en `config.js`, por ejemplo `'https://alyahylautaro.com'`.
   2. Ejecuta `node scripts/construir.mjs` y vuelve a empaquetar. Así `og:image` tendrá la URL absoluta que piden WhatsApp y las redes.

### Dónde está publicada

- **https://alyahylautaro.com** se sirve con GitHub Pages desde el repositorio `alevillar-max/invitacion` (rama `main`, raíz). Para actualizarla, sube allí los archivos de `boda/` con «Add file» → «Upload files».
- El dominio está comprado en Netlify, que gestiona su DNS: 4 registros A a GitHub Pages (185.199.108–111.153) y un CNAME `www` → `alevillar-max.github.io`.
- El archivo `web/CNAME` le indica a GitHub Pages el dominio propio.

La página lleva `noindex` para que los buscadores no la indexen, y no incluye analítica.

## Pruebas

Con el servidor local en marcha:

```bash
node pruebas/probar.js http://localhost:8080/ capturas
```
