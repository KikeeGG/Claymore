# Claymore

Para mi papa, de Kike.

Web app (HTML, CSS y JavaScript sin librerías) para consultar armas, armaduras, hechizos, talismanes y objetos
clave de Elden Ring, pensada para el iPhone:
se abre en Safari y se añade a la pantalla de inicio.

Cada pestaña tiene buscador (en español o en inglés) y filtros. Cada ficha muestra la imagen, las cifras, el
efecto y la descripción. Las armas se ven sin mejorar y al máximo, y en báculos y sellos se calcula el poder de
hechizo con tus atributos.

Cada ficha explica además dónde se consigue (botín, tienda, jefe, paso de una misión...) y, cuando se sabe el
lugar, lo marca en el mapa con un icono según el tipo de sitio: cueva, catacumbas, castillo, al aire libre...
La marca señala el lugar, no el punto exacto del objeto; si solo se sabe la región, se dibuja una zona aproximada.
El mapa no cubre las zonas del DLC.

La barra de abajo separa la app en tres partes:

- **Objetos**: las pestañas de armas, armaduras, hechizos, talismanes y lágrimas del vial de médika milagrosa (con el
  propio vial). Las lágrimas del DLC van en inglés y sin mapa.
  En "Todas" salen en un orden al azar, distinto cada vez que se abre la app; con un filtro o buscando, por orden
  alfabético.
- **Builds**: sangrado, sagrado, congelación, podredumbre, veneno, locura, sueño, muerte, fuego, rayo y magia. Cada una
  empieza con una build recomendada ya montada (origen, atributos a nivel 150, armas, armadura, talismanes,
  hechizos, lágrimas y cómo jugarla; toda del juego base) y después
  reúne las armas y escudos que ya lo hacen, las que admiten la afinidad (y dónde está su hoja de afilar), y las
  armaduras, talismanes, hechizos y lágrimas que la potencian. Lo que solo protege de ese daño no se incluye.
- **Objetos clave**: medallones, llaves, objetos de misión, esferas de vendedor y de piedras de forja, mejoras
  (semillas, lágrimas sagradas...), herramientas, runas, fragmentos de mapa, libros y recetas. Los del DLC llevan el
  nombre y la descripción en inglés.

## Carpetas

El proyecto está separado en modelo, vista y controlador:

```
index.html            La página. Carga el código en orden: modelo, vista, controlador
manifest.json         Datos para instalarla en la pantalla de inicio
service-worker.js     Modo sin conexión y caché de imágenes

modelo/               Qué datos hay y qué se calcula con ellos
  config.js             nombres fijos y secciones
  carga.js              carga de los datos
  busqueda.js           buscador
  calculos.js           poder de hechizo, armas de cada build, sitios del mapa
  datos/                los .json (armas, armaduras, hechizos, talismanes, lágrimas, builds, lugares y claves)

vista/                Lo que se ve
  style.css             estilos
  elementos.js          elementos e imágenes
  piezas.js             trozos comunes de las fichas
  lista.js              la lista de cada pestaña y sus filtros
  fichas.js             la ficha de cada objeto
  mapa.js               el mapa y "Dónde se consigue"
  builds.js             la pantalla de builds

controlador/          Qué pasa al tocar cada cosa
  navegacion.js         pantallas, pestañas, filtros y gesto "atrás"
  inicio.js             arranque

recursos/             Iconos, pantallas de carga (splash), tipografía y mapa troceado
herramientas/         Programas que generan los datos y los recursos (no forman parte de la app)
```

`index.html`, `manifest.json` y `service-worker.js` tienen que estar en la raíz: el modo sin conexión solo alcanza
a su carpeta y las que cuelgan de ella.

Al cambiar un archivo de la app hay que subir su número `?v=` en `index.html` y `service-worker.js`, y el de
`claymore-estatico-` en este último.

## Herramientas

| Archivo | Para qué sirve |
|---|---|
| `generar-armas.py`, `generar-resto.py` | Vuelven a generar los datos (`comun.py` es compartido) |
| `generar-lagrimas.py`, `generar-builds.py` | Vuelven a generar `lagrimas.json` y `builds.json` (las listas y las builds recomendadas están escritas a mano dentro). Después hay que pasar `generar-lugares.py` |
| `generar-claves.py` | Vuelve a generar `claves.json` (la lista de objetos de cada grupo está escrita a mano dentro). Después hay que pasar `generar-lugares.py` |
| `efectos-armaduras.json` | Efecto real de las piezas de armadura que tienen alguno (lo usa `generar-resto.py`) |
| `generar-lugares.py`, `generar-mapa.py` | Vuelven a generar `lugares.json` y `recursos/mapa/` (el segundo necesita Pillow) |
| `generar-arte.py`, `arte/` | Vuelve a generar el logo, los iconos y las pantallas de carga |
| `traducciones.json` | Traducción propia de las explicaciones de la wiki |
| `enemigos.py`, `enemigos.json` | Qué enemigo suelta cada objeto: nombres en español y correcciones revisadas a mano |

## Fuentes

- Armas (requisitos, daño, escalado y efectos): [elden-ring-weapon-calculator](https://github.com/ThomasJClark/elden-ring-weapon-calculator), licencia MIT, © 2022 Tom Clark.
- Iconos, cifras, efectos y textos en inglés: [Elden Ring Wiki](https://eldenring.wiki.gg), CC BY-SA 4.0. Los iconos son del juego.
- Cifras del juego base: parámetros 1.10 recopilados en [erdb](https://github.com/EldenRingDatabase/erdb). Mandan sobre la wiki salvo cambios de parches posteriores.
- Nombres y descripciones en español: textos oficiales del juego base recopilados en [elden-ring-data/msg](https://github.com/elden-ring-data/msg). El DLC aparece en inglés.
- Dónde se consigue: apartado "Acquisition" de [Elden Ring Wiki](https://eldenring.wiki.gg), CC BY-SA 4.0, traducido para esta app (los nombres son los oficiales en español). Posiciones: mapas interactivos de la misma wiki.
- Mapa: imagen del mapa del juego, propiedad de FromSoftware, tomada de la wiki.
- Tipografía: [EB Garamond](https://github.com/octaviopardo/EBGaramond12) en logo, títulos y botones, y [Literata](https://github.com/googlefonts/literata), más fácil de leer, en los textos. SIL Open Font License (ver `recursos/fuentes/LICENSE.txt`).

Proyecto personal sin relación con FromSoftware ni Bandai Namco.
