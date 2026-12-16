# Icônes de l'appli installable : motif original (plateau hexagonal, rune en losange), dessiné ici, sans rien de l'éditeur.
# Usage : python scripts/make-pwa-icons.py  -> public/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, favicon.ico
import math, os
from PIL import Image, ImageDraw

BG = (17, 24, 39)        # gris très sombre, comme le fond de l'appli
PLATE = (30, 27, 75)     # indigo sombre
VIOLET = (124, 58, 237)
LIGHT = (221, 214, 254)
S = 2048                 # dessin en grand, réduit ensuite

def hexagon(cx, cy, r):
    return [(cx + r * math.cos(math.radians(60 * i - 90)), cy + r * math.sin(math.radians(60 * i - 90))) for i in range(6)]

def draw(maskable):
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, S, S], fill=BG)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=BG)
    k = 0.80 if maskable else 0.92          # zone sûre : 80 % pour la version masquable
    cx = cy = S / 2
    R = S / 2 * k * 0.86
    d.polygon(hexagon(cx, cy, R), fill=PLATE, outline=VIOLET, width=int(S * 0.035))
    d.polygon(hexagon(cx, cy, R * 0.68), outline=LIGHT, width=int(S * 0.018))
    r = R * 0.34
    d.polygon([(cx, cy - r), (cx + r * 0.62, cy), (cx, cy + r), (cx - r * 0.62, cy)], fill=VIOLET)
    r2 = r * 0.45
    d.polygon([(cx, cy - r2), (cx + r2 * 0.62, cy), (cx, cy + r2), (cx - r2 * 0.62, cy)], fill=LIGHT)
    return img

os.makedirs('public', exist_ok=True)
std, mask = draw(False), draw(True)
std.resize((192, 192), Image.LANCZOS).save('public/icon-192.png')
std.resize((512, 512), Image.LANCZOS).save('public/icon-512.png')
mask.resize((512, 512), Image.LANCZOS).save('public/icon-maskable-512.png')
# apple-touch-icon : pas de transparence, plein cadre
mask.convert('RGB').resize((180, 180), Image.LANCZOS).save('public/apple-touch-icon.png')
std.resize((48, 48), Image.LANCZOS).save('public/favicon.ico', sizes=[(48, 48)])
print('ok')
