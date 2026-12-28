# Claymore

Para mi papa, de Kike.

Web app (HTML, CSS y JavaScript sin librerías) para consultar armas, armaduras, hechizos y talismanes de
Elden Ring, pensada para el iPhone:
se abre en Safari y se añade a la pantalla de inicio.

Cada pestaña tiene buscador (en español o en inglés) y filtros. Cada ficha muestra la imagen, las cifras, el
efecto y la descripción. Las armas se ven sin mejorar y al máximo, y en báculos y sellos se calcula el poder de
hechizo con tus atributos.

Cada ficha explica además dónde se consigue (botín, tienda, jefe, paso de una misión...) y, cuando se sabe el
lugar, lo marca en el mapa con un icono según el tipo de sitio: cueva, catacumbas, castillo, al aire libre...
La marca señala el lugar, no el punto exacto del objeto; si solo se sabe la región, se dibuja una zona aproximada.
El mapa no cubre las zonas del DLC.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `style.css`, `app.js` | La app |
| `armas.json`, `armaduras.json`, `hechizos.json`, `talismanes.json` | Datos de cada sección |
| `lugares.json`, `mapa/` | Dónde se consigue cada objeto y el mapa troceado |
| `fuentes/` | Tipografía, guardada en la app para que funcione sin conexión |
| `service-worker.js` | Modo sin conexión y caché de imágenes |
| `herramientas/generar-armas.py`, `generar-resto.py` | Vuelven a generar los datos (`comun.py` es compartido) |
| `herramientas/generar-lugares.py`, `generar-mapa.py` | Vuelven a generar `lugares.json` y `mapa/` (el segundo necesita Pillow) |
| `herramientas/generar-arte.py`, `arte/` | Vuelve a generar el logo, los iconos y las pantallas de carga (`splash/`) |
| `herramientas/traducciones.json` | Traducción propia de las explicaciones de la wiki |
| `herramientas/enemigos.py`, `enemigos.json` | Qué enemigo suelta cada objeto: nombres en español y correcciones revisadas a mano |

## Fuentes

- Armas (requisitos, daño, escalado y efectos): [elden-ring-weapon-calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator), licencia MIT, © 2022 Tom Clark.
- Iconos, cifras, efectos y textos en inglés: [Elden Ring Wiki](https://eldenring.wiki.gg), CC BY-SA 4.0. Los iconos son del juego.
- Cifras del juego base: parámetros 1.10 recopilados en [erdb](https://github.com/EldenRingDatabase/erdb). Mandan sobre la wiki salvo cambios de parches posteriores.
- Nombres y descripciones en español: textos oficiales del juego base recopilados en [elden-ring-data/msg](https://github.com/elden-ring-data/msg). El DLC aparece en inglés.
- Dónde se consigue: apartado "Acquisition" de [Elden Ring Wiki](https://eldenring.wiki.gg), CC BY-SA 4.0, traducido para esta app (los nombres son los oficiales en español). Posiciones: mapas interactivos de la misma wiki.
- Mapa: imagen del mapa del juego, propiedad de FromSoftware, tomada de la wiki.
- Tipografía: [EB Garamond](https://github.com/octaviopardo/EBGaramond12), SIL Open Font License (ver `fuentes/LICENSE.txt`).

Proyecto personal sin relación con FromSoftware ni Bandai Namco.
