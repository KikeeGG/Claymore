#!/usr/bin/env python3
"""Genera el logo, los iconos (de la app y de la barra de abajo) y las pantallas de carga de iPhone a partir de herramientas/arte/
y los deja en recursos/iconos/ y recursos/splash/.

arte/claymore.png: icono del objeto Claymore de Dark Souls (FromSoftware / Bandai Namco),
                   tomado de github.com/SlendyMawn/DarkSoulsItemIcons
arte/portada.jpg:  imagen de Elden Ring para la pantalla de carga
arte/barra-arma.png, barra-llama.png, barra-uva.png: iconos del Espadón de la luna negra, de
                   «Llama, dame fuerza» y de la Uva Shabriri de Elden Ring (FromSoftware),
                   tomados de https://eldenring.wiki.gg. Salen en la pantalla de inicio y en la barra

Necesita Pillow. Imprime las etiquetas <link rel="apple-touch-startup-image"> para index.html.
"""
import pathlib
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ARTE = RAIZ / "herramientas" / "arte"
ICONOS = RAIZ / "recursos" / "iconos"
ORO = (201, 164, 92)
FONDO_ICONO = (7, 6, 5)
EJE = 89  # centro de la espada dentro del dibujo (la sombra del suelo la descentra)

# (ancho, alto) en px CSS, factor de píxeles
PANTALLAS = [
    (320, 568, 2), (375, 667, 2), (414, 736, 3), (375, 812, 3), (414, 896, 2), (414, 896, 3),
    (360, 780, 3), (390, 844, 3), (428, 926, 3), (393, 852, 3), (430, 932, 3),
    (402, 874, 3), (420, 912, 3), (440, 956, 3),
]


def ampliar(imagen, alto):
    grande = imagen.resize((round(imagen.width * alto / imagen.height), alto), Image.LANCZOS)
    return grande.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


def icono(espada, lado):
    lienzo = Image.new("RGB", (lado, lado), FONDO_ICONO)
    # resplandor dorado detrás de la hoja, para que la empuñadura oscura no se pierda
    halo = Image.new("L", (lado, lado), 0)
    ImageDraw.Draw(halo).ellipse((lado * 0.2, lado * 0.12, lado * 0.8, lado * 0.82), fill=42)
    lienzo.paste(ORO, (0, 0), halo.filter(ImageFilter.GaussianBlur(lado * 0.13)))
    grande = ampliar(espada, round(lado * 0.84))
    escala = grande.height / espada.height
    lienzo.paste(grande, (round(lado / 2 - EJE * escala), (lado - grande.height) // 2), grande)
    return lienzo


def icono_barra(dibujo, brillo=1.0, lado=192):
    """El objeto recortado y centrado en un cuadrado, para que llene el hueco de la barra."""
    recorte = dibujo.crop(dibujo.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())
    recorte.thumbnail((lado, lado), Image.LANCZOS)
    lienzo = Image.new("RGBA", (lado, lado))
    lienzo.paste(recorte, ((lado - recorte.width) // 2, (lado - recorte.height) // 2))
    # las hojas oscuras se pierden sobre el negro de la barra: se aclaran, sin tocar la transparencia
    alfa = lienzo.getchannel("A")
    lienzo = ImageEnhance.Brightness(lienzo.convert("RGB")).enhance(brillo).convert("RGBA")
    lienzo.putalpha(alfa)
    return lienzo


def fundido(ancho, alto, borde):
    """Máscara que desvanece los bordes de la foto en el negro del fondo."""
    mascara = Image.new("L", (ancho, alto), 0)
    ImageDraw.Draw(mascara).rectangle((borde, borde, ancho - borde, alto - borde), fill=255)
    return mascara.filter(ImageFilter.GaussianBlur(borde / 2.2))


def main():
    espada = Image.open(ARTE / "claymore.png").convert("RGBA")
    for lado in (180, 192, 512):
        icono(espada, lado).save(ICONOS / f"icon-{lado}.png", optimize=True)
    # La espada sola, para la cabecera de la app
    ampliar(espada.crop(espada.getbbox()), 132).save(ICONOS / "logo.png", optimize=True)

    for parte, fichero, brillo in (("objetos", "barra-arma.png", 1.9), ("builds", "barra-llama.png", 1.0),
                                   ("claves", "barra-uva.png", 1.1)):
        icono_barra(Image.open(ARTE / fichero).convert("RGBA"), brillo).save(ICONOS / f"barra-{parte}.png", optimize=True)

    foto = Image.open(ARTE / "portada.jpg").convert("RGB")
    centro = 367  # el asta del emblema
    foto = foto.crop((centro - 215, 0, centro + 215, 410))
    negro = foto.getpixel((2, 2))
    (RAIZ / "recursos" / "splash").mkdir(parents=True, exist_ok=True)
    for w, h, r in PANTALLAS:
        ancho, alto = w * r, h * r
        lienzo = Image.new("RGB", (ancho, alto), negro)
        ancho_foto = round(ancho * 0.92)
        grande = foto.resize((ancho_foto, round(foto.height * ancho_foto / foto.width)), Image.LANCZOS)
        lienzo.paste(grande, ((ancho - grande.width) // 2, (alto - grande.height) // 2),
                     fundido(*grande.size, ancho_foto // 12))
        ruta = f"recursos/splash/splash-{ancho}x{alto}.png"
        # 256 colores bastan para oro sobre negro y el archivo pesa la tercera parte
        lienzo.quantize(256, dither=Image.Dither.FLOYDSTEINBERG).save(RAIZ / ruta, optimize=True)
        print(f'    <link rel="apple-touch-startup-image" href="{ruta}" media="(device-width: {w}px) '
              f'and (device-height: {h}px) and (-webkit-device-pixel-ratio: {r}) and (orientation: portrait)">')


if __name__ == "__main__":
    main()
