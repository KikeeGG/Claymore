# Claymore

Para mi papa, de Kike.

Web app (HTML, CSS y JavaScript sin librerías) para consultar las armas de Elden Ring, pensada para el iPhone:
se abre en Safari y se añade a la pantalla de inicio.

Busca un arma o un escudo (en español o en inglés) o filtra por categoría y verás su imagen, daño, efectos,
escalado, requisitos, protección y descripción, sin mejorar y al máximo. En báculos y sellos, escribe tus
atributos para calcular el poder de hechizo.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `style.css`, `app.js` | La app |
| `datos.json` | Datos de las armas |
| `service-worker.js` | Modo sin conexión y caché de imágenes |
| `herramientas/generar-datos.py` | Vuelve a generar `datos.json` |

## Fuentes

- Requisitos, daño, escalado y efectos: [elden-ring-weapon-calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator), licencia MIT, © 2022 Tom Clark.
- Iconos, peso, crítico, bloqueo y descripciones en inglés: [Elden Ring Wiki](https://eldenring.wiki.gg), CC BY-SA 4.0. Los iconos son del juego.
- Nombres y descripciones en español: textos oficiales del juego base recopilados en [elden-ring-data/msg](https://github.com/elden-ring-data/msg). El DLC aparece en inglés.

Proyecto personal sin relación con FromSoftware ni Bandai Namco.
