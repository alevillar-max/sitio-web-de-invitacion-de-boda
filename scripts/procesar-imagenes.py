"""Convierte los originales de /originales en los recursos optimizados de /web/assets/img."""
from PIL import Image, ImageFilter, ImageOps
from collections import deque
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = os.path.join(ROOT, 'originales'); D = os.path.join(ROOT, 'web', 'assets', 'img')
os.makedirs(D, exist_ok=True)

def save(im, name, q=78):
    im.save(os.path.join(D, name), 'WEBP', quality=q, method=6)

def widths(src, base, ws, q=76):
    im = Image.open(os.path.join(O, src)).convert('RGB')
    for w in ws:
        h = round(im.height * w / im.width)
        save(im.resize((w, h), Image.LANCZOS), f'{base}-{w}.webp', q)

def is_bg(p, t=236, s=14):
    r, g, b = p[:3]
    return min(r, g, b) >= t and max(r, g, b) - min(r, g, b) <= s

def cutout(im, t=236, s=14, seeds='border'):
    """Quita el fondo blanco conectado al borde (relleno por inundación) y suaviza el borde."""
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    mask = Image.new('L', (w, h), 255); mp = mask.load()
    seen = bytearray(w * h); q = deque()
    starts = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    if seeds == 'top': starts = [(x, 0) for x in range(w)]
    for x, y in starts:
        if is_bg(px[x, y], t, s) and not seen[y * w + x]:
            seen[y * w + x] = 1; q.append((x, y))
    while q:
        x, y = q.popleft(); mp[x, y] = 0
        for nx, ny in ((x+1, y), (x-1, y), (x, y+1), (x, y-1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and is_bg(px[nx, ny], t, s):
                seen[ny * w + nx] = 1; q.append((nx, ny))
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    im.putalpha(mask)
    return im

def trim(im, pad=6):
    bb = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    x0, y0, x1, y1 = bb
    return im.crop((max(0, x0-pad), max(0, y0-pad), min(im.width, x1+pad), min(im.height, y1+pad)))

# Sobres (póster del vídeo y fallback)
widths('sobre-cerrado.jpg', 'sobre-cerrado', [540, 720, 1080], 74)
widths('sobre-abierto.jpg', 'sobre-abierto', [540, 720, 1080], 74)
# Portada
widths('portada.jpg', 'portada', [480, 720, 1080], 74)

# Guirnalda recortada
g = trim(cutout(Image.open(os.path.join(O, 'flores-transicion.jpg'))))
for w in (480, 960):
    save(g.resize((w, round(g.height * w / g.width)), Image.LANCZOS), f'flores-transicion-{w}.webp', 80)

# Textura de papel (rosa) y grano neutro para las bandas teñidas
t = Image.open(os.path.join(O, 'textura-papel.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS)
save(t, 'textura-papel.webp', 70)
gray = ImageOps.grayscale(t); mean = sum(gray.getdata()) / (512 * 512)
grain = gray.point(lambda v: max(0, min(255, round(255 - (mean - v) * 2.2 - 3))))
save(grain.convert('RGB'), 'grano-papel.webp', 70)

# Bordes rasgados: tres tiras
pr = Image.open(os.path.join(O, 'papel-rasgado.jpg')).convert('RGB')
W, H = pr.size; px = pr.load()
rows = [any(not is_bg(px[x, y], 240, 12) for x in range(100, W - 100, 8)) for y in range(H)]
bands, y = [], 0
while y < H:
    if rows[y]:
        y0 = y
        while y < H and rows[y]: y += 1
        if y - y0 > 60: bands.append((y0, y))
    y += 1
colors = []
for i, (y0, y1) in enumerate(bands[:3]):
    strip = pr.crop((40, max(0, y0 - 8), W - 40, y0 + int((y1 - y0) * 0.75)))
    c = cutout(strip, 238, 12, seeds='top')
    c = c.resize((960, round(c.height * 960 / c.width)), Image.LANCZOS)
    save(c, f'rasgado-{i+1}.webp', 80)
    body = strip.crop((strip.width // 4, int(strip.height * .55), strip.width * 3 // 4, int(strip.height * .95)))
    avg = tuple(round(sum(ch) / len(ch)) for ch in zip(*body.getdata()))
    colors.append('#%02X%02X%02X' % avg)
print('colores bandas', colors)

# Rosa recortada
r = trim(cutout(Image.open(os.path.join(O, 'rosa.jpg')), 240, 12))
for w in (96, 192):
    save(r.resize((w, round(r.height * w / r.width)), Image.LANCZOS), f'rosa-{w}.webp', 82)

# Pétalos: uno por cuadrante
p = Image.open(os.path.join(O, 'petalos.jpg')).convert('RGB'); pw, ph = p.size
for i, (x, y) in enumerate([(0, 0), (pw // 2, 0), (0, ph // 2), (pw // 2, ph // 2)]):
    c = trim(cutout(p.crop((x, y, x + pw // 2, y + ph // 2)), 240, 12))
    c.thumbnail((200, 200), Image.LANCZOS)
    save(c, f'petalo-{i+1}.webp', 82)

# Lugar
l = Image.open(os.path.join(O, 'lugar.jpg')).convert('RGB')
for w in (480, 960):
    save(l.resize((w, round(l.height * w / l.width)), Image.LANCZOS), f'lugar-{w}.webp', 76)

# Sello para el cierre (recorte circular del sobre cerrado)
s = Image.open(os.path.join(O, 'sobre-cerrado.jpg')).convert('RGB')
cx, cy, rad = int(sys.argv[1]) if len(sys.argv) > 1 else 766, int(sys.argv[2]) if len(sys.argv) > 2 else 1370, int(sys.argv[3]) if len(sys.argv) > 3 else 222
seal = s.crop((cx - rad, cy - rad, cx + rad, cy + rad)).resize((320, 320), Image.LANCZOS).convert('RGBA')
m = Image.new('L', (320 * 4, 320 * 4), 0)
from PIL import ImageDraw
ImageDraw.Draw(m).ellipse((8, 8, 320 * 4 - 8, 320 * 4 - 8), fill=255)
seal.putalpha(m.resize((320, 320), Image.LANCZOS))
save(seal, 'sello.webp', 85)
print('ok')

# Vinilo de la playlist (recortado)
vin = trim(cutout(Image.open(os.path.join(O, 'vinilo.jpg')), 240, 12))
for w in (240, 480):
    save(vin.resize((w, round(vin.height * w / vin.width)), Image.LANCZOS), f'vinilo-{w}.webp', 82)
print('vinilo ok')

# Siluetas del código de vestimenta (recortadas)
ve = trim(cutout(Image.open(os.path.join(O, 'vestimenta.jpg')), 236, 14))
for h in (180, 360):
    save(ve.resize((round(ve.width * h / ve.height), h), Image.LANCZOS), f'vestimenta-{h}.webp', 85)
print('vestimenta ok', ve.size)
