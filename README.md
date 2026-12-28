# Claymore

Para mi papa, de Kike.

Web app (HTML, CSS y JavaScript sin librerías) para consultar armas, armaduras, hechizos y talismanes de
Elden Ring, pensada para el iPhone:
se abre en Safari y se añade a la pantalla de inicio.

Cada pestaña tiene buscador (en español o en inglés) y filtros. Cada ficha muestra la imagen, las cifras, el
efecto y la descripción. Las armas se ven sin mejorar y al máximo, y en báculos y sellos se calcula el poder de
hechizo con tus atributos.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `style.css`, `app.js` | La app |
| `armas.json`, `armaduras.json`, `hechizos.json`, `talismanes.json` | Datos de cada sección |
| `fuentes/` | Tipografía, guardada en la app para que funcione sin conexión |
| `service-worker.js` | Modo sin conexión y caché de imágenes |
| `herramientas/generar-armas.py`, `generar-resto.py` | Vuelven a generar los datos (`comun.py` es compartido) |

## Fuentes

- Armas (requisitos, daño, escalado y efectos): [elden-ring-weapon-calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator), licencia MIT, © 2022 Tom Clark.
- Iconos, cifras, efectos y textos en inglés: [Elden Ring Wiki](https://eldenring.wiki.gg), CC BY-SA 4.0. Los iconos son del juego.
- Cifras del juego base: parámetros 1.10 recopilados en [erdb](https://github.com/EldenRingDatabase/erdb). Mandan sobre la wiki salvo cambios de parches posteriores.
- Nombres y descripciones en español: textos oficiales del juego base recopilados en [elden-ring-data/msg](https://github.com/elden-ring-data/msg). El DLC aparece en inglés.
- Tipografía: [EB Garamond](https://github.com/octaviopardo/EBGaramond12), SIL Open Font License (ver `fuentes/LICENSE.txt`).

Proyecto personal sin relación con FromSoftware ni Bandai Namco.
