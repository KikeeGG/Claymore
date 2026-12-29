"""Trocea los mapas del juego (copias de eldenring.wiki.gg) en mosaicos para la app.

Cada mapa mide 9645x9119, el mismo sistema de coordenadas que usa lugares.json. Se guarda
a mitad de tamaño en trozos de 512 px (cada uno cubre 1024 unidades) más una vista general,
así el móvil solo descarga la zona que está mirando."""
import io, pathlib
from PIL import Image
import comun

RAIZ = pathlib.Path(__file__).resolve().parent.parent
MAPAS = {"superficie": "File:ER Map Lands Between 1.13.webp",
         "subsuelo": "File:ER Map Great Underground Rivers 1.13.webp"}
ANCHO, ALTO, LADO = 9645, 9119, 512

Image.MAX_IMAGE_PIXELS = None


def main():
    for nombre, fichero in MAPAS.items():
        pagina = comun.wiki(prop="imageinfo", iiprop="url", titles=fichero)["query"]["pages"][0]
        mapa = Image.open(io.BytesIO(comun.descargar(pagina["imageinfo"][0]["url"]))).convert("RGB")
        assert mapa.size == (ANCHO, ALTO), f"{fichero} mide {mapa.size}"
        medio = mapa.resize((ANCHO // 2, ALTO // 2), Image.LANCZOS)
        carpeta = RAIZ / "recursos" / "mapa" / nombre
        carpeta.mkdir(parents=True, exist_ok=True)
        for fila in range((medio.height + LADO - 1) // LADO):
            for columna in range((medio.width + LADO - 1) // LADO):
                x, y = columna * LADO, fila * LADO
                trozo = medio.crop((x, y, min(x + LADO, medio.width), min(y + LADO, medio.height)))
                trozo.save(carpeta / f"{columna}_{fila}.webp", quality=68, method=6)
        mapa.resize((1024, round(ALTO * 1024 / ANCHO)), Image.LANCZOS).save(
            RAIZ / "recursos" / "mapa" / f"{nombre}.webp", quality=72, method=6)
        total = sum(f.stat().st_size for f in carpeta.iterdir())
        print(f"{nombre}: {len(list(carpeta.iterdir()))} trozos, {total // 1024} KB")


if __name__ == "__main__":
    main()
