"""Crea boda-para-subir.zip con una única carpeta boda/ y solo los archivos que usa la web.
Comprueba que cada ruta referenciada existe con las mismas mayúsculas y minúsculas."""
import os, re, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB = os.path.join(ROOT, 'web')
todos = set()
for d, _, fs in os.walk(WEB):
    for f in fs:
        todos.add(os.path.relpath(os.path.join(d, f), WEB).replace(os.sep, '/'))

ref = set(['index.html', 'vercel.json']); faltan = []
patron = re.compile(r'''(?:src|href|srcset|data-src|data-srcset|poster|content|url)\s*[=(]\s*["']?([^"')]+)|['"]((?:assets|css|js|vendor)/[^'"]+)['"]''')
def rutas(texto, base):
    for m in patron.finditer(texto):
        val = m.group(1) or m.group(2)
        for parte in val.split(','):
            r = parte.strip().split(' ')[0]
            if not r or r.startswith(('http', 'data:', '#', 'mailto:', 'blob:')) or '.' not in r.split('/')[-1]:
                continue
            yield os.path.normpath(os.path.join(base, r)).replace(os.sep, '/')
pendientes = ['index.html']
while pendientes:
    f = pendientes.pop()
    if not f.endswith(('.html', '.css', '.js')) or f.startswith('vendor/'):
        continue
    texto = open(os.path.join(WEB, f), encoding='utf8').read()
    # En JS las rutas son relativas al documento (index.html), no al archivo .js
    encontrados = ([os.path.normpath(m).replace(os.sep, '/') for m in re.findall(r'''['"]((?:assets|css|js|vendor)/[^'"]+\.[a-z0-9]+)['"]''', texto)]
                   if f.endswith('.js') else rutas(texto, os.path.dirname(f)))
    for r in encontrados:
        if r.endswith('no-existe.mp4'):
            continue
        if r not in todos:
            faltan.append(f'{f} → {r}'); continue
        if r not in ref:
            ref.add(r); pendientes.append(r)
# Rutas construidas en JS (pétalos del canvas: 'assets/img/petalo-' + i + '.webp')
for i in range(1, 5):
    r = f'assets/img/petalo-{i}.webp'
    (ref.add(r) if r in todos else faltan.append('app.js → ' + r))

# Imagen para compartir: og:image usa la URL absoluta del dominio, así que no se detecta como ruta relativa.
r = 'assets/img/compartir.jpg'
(ref.add(r) if r in todos else faltan.append('og:image → ' + r))

# Dominio propio para GitHub Pages.
if 'CNAME' in todos: ref.add('CNAME')

if faltan:
    print('FALTAN ARCHIVOS (o difieren mayúsculas/minúsculas):\n  ' + '\n  '.join(faltan)); sys.exit(1)
sobran = sorted(todos - ref)
if sobran: print('No se incluyen (no referenciados):', ', '.join(sobran))
destino = os.path.join(ROOT, 'boda-para-subir.zip')
with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as z:
    for r in sorted(ref):
        z.write(os.path.join(WEB, r), 'boda/' + r)
print(f'{len(ref)} archivos → {destino} ({os.path.getsize(destino) / 1e6:.2f} MB)')
