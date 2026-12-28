# Claymore

Para mi papa, de Kike.

Web app (HTML, CSS y JavaScript sin librerías) para consultar las armas de Elden Ring, pensada para el iPhone:
se abre en Safari y se añade a la pantalla de inicio.

Busca un arma o filtra por categoría y verás su imagen, daño, efectos, escalado, requisitos y descripción,
sin mejorar y al máximo.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `style.css`, `app.js` | La app |
| `datos.json` | Datos de las armas |
| `service-worker.js` | Modo sin conexión y caché de imágenes |
| `herramientas/generar-datos.py` | Vuelve a generar `datos.json` |

## Fuentes

- Requisitos, daño, escalado y efectos: [elden-ring-weapon-calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator), licencia MIT, © 2022 Tom Clark.
- Imágenes, descripciones, peso y crítico: [Elden Ring Fan API](https://eldenring.fanapis.com). Solo cubre el juego base.

Proyecto personal sin relación con FromSoftware ni Bandai Namco.
