# Claymore: decisiones

## Cómo trabajar
- Cambios pequeños: probar solo lo que se toca. La batería completa, para cambios grandes (Kike: "tardas un montón").
- Publicar es hacer push a main (GitHub Pages: https://kikeegg.github.io/Claymore/).
- Al tocar código o estilos, subir su ?v= en index.html y service-worker.js, y el número de claymore-estatico (ahora ?v=25 y claymore-estatico-v27). Más sencillo: subir a la vez el ?v= de todos los .js.

## Estructura
- Referencia de estilo y estructura: KikeeGG/Ultraball.
- modelo/ (config, carga, búsqueda, cálculos y datos/), vista/, controlador/, recursos/, herramientas/ y docs/. En la raíz solo index.html, manifest.json, service-worker.js y README.md.
- Sin librerías ni módulos: varios <script> en index.html y el orden importa (modelo, vista, controlador; controlador/inicio.js el último). La vista no cambia el estado de navegación: llama al controlador.

## Datos
- Cada .json de modelo/datos/ (salvo copias.json, ver Mapa) sale de un script de herramientas/ (generar-armas, generar-resto, generar-lagrimas, generar-builds, generar-claves, generar-lugares).
- Fuentes: números de armas de ThomasJClark/elden-ring-weapon-calculator; iconos y textos en inglés de eldenring.wiki.gg; español oficial de elden-ring-data/msg (solo juego base). No se usa eldenring.fanapis.com.
- En armaduras, hechizos y talismanes del juego base mandan los archivos del juego (EldenRingDatabase/erdb) sobre la wiki, salvo parche posterior anotado en la wiki.
- El efecto de las armaduras sale de herramientas/efectos-armaduras.json.
- DLC: nombres y descripciones en inglés. "Dónde se consigue" sí en español, con los lugares del DLC en inglés.
- Los objetos exclusivos de la Tarnished Edition (lista en herramientas/comun.py) llevan aviso. Lo que la wiki no explica se completa a mano en comun.py y generar-lugares.py (A_MANO y COPIAS).
- Orden para regenerar: generar-lagrimas, generar-builds, generar-claves y después generar-lugares. Ojo: generar-lugares relee toda la wiki y puede cambiar explicaciones ya publicadas (revisar el diff). Cambiar solo las builds recomendadas no lo necesita.

## Lo que ha pedido Kike
- Tiene que leerse bien con mala vista: textos en Literata, grandes, sin cursiva y en gris claro. EB Garamond solo para logo, títulos, pestañas y botones.
- Aspecto profesional, estética del menú de equipo de Elden Ring, sin bloques de datos. En las fichas, requisitos y escalado antes que el resto.
- Sin jefes, de momento.
- Sin pantalla de inicio (se publicó y pidió quitarla "completamente").
- En "Todas", las pestañas de Objetos salen al azar en cada apertura. Con filtro o buscando, alfabético. Objetos clave, siempre alfabético.
- Barra inferior: Objetos, Builds y Objetos clave (iconos: Espadón de la luna negra, llama de "Llama, dame fuerza" y Uva Shabriri).
- Objetos clave: sección propia; le gusta como está. Lista a mano en generar-claves.py; dónde está cada vendedor, en DONDE_ESTA de generar-lugares.py.
- Lágrimas: quinta pestaña de Objetos. Nada de apartado propio del vial ni de "tu mezcla".
- En Builds no hay atajos a cada lista ni la nota "Toca un objeto...".
- En cada build, las listas empiezan con el título "Todo el repertorio de ítems de ..." para que se vea que la recomendada ha terminado.
- El tipo de build se elige con un botón grande (arma, nombre y "Cambiar") que despliega la lista; Kike lo eligió entre cuatro diseños. Debajo va solo la definición de la build, sin repetir el nombre.
- En Builds no sale lo de las afinidades (hojas de afilar y armas que las admiten): pidió quitarlo. Las hojas siguen en Objetos clave.
- Sin la nota "No salen las cosas que solo protegen..." al final de cada build. Kike va quitando textos explicativos: no añadir frases de ayuda que no pida.
- "Para mi papá, de Kike" va al final del body: al final del scroll y, en páginas con poco contenido, pegado abajo (justo encima de la barra). No fijo en pantalla ni metido entre las pestañas.
  Antes se probó fijo bajo la barra y no era eso.
- Tocar CLAYMORE, en cualquier pantalla, deja la parte en la que se está (Objetos, Builds u Objetos clave) como recién abierta. La flecha de volver es un botón dorado y grande: pidió que destacara más.
- La ficha de un objeto va sin pestañas ni buscador, y el mapa sin la frase "La marca señala el lugar...".
- La página no se amplía con los dedos, solo el mapa. Splash con el emblema de Elden Ring; icono y cabecera con la Claymore de Dark Souls.
- Si algo lo suelta un enemigo, el encabezado dice cuál (nombres y correcciones en herramientas/enemigos.json).

## Builds
- Sangrado, sagrado, congelación, podredumbre, veneno, locura, sueño, muerte, fuego, rayo y magia. En las listas solo entra lo que potencia, no lo que protege.
- Cada una empieza con una "Build recomendada" (MONTADAS en generar-builds.py): origen, atributos a nivel 150 y equipo, todo del juego base. El generador comprueba nivel, requisitos, peso bajo el 70 % y talismanes incompatibles (Insignia con espada alada podrida y Prótesis de Millicent no salen en la misma partida).
- Hechas con guías de diciembre de 2026 y ajustadas a mano; sin probar jugando.

## Mapa
- "Dónde se consigue" con mapa e icono según el tipo de sitio. La marca señala el lugar, no el punto exacto. El DLC no tiene mapa.
- Los objetos de los que hay varios (semillas doradas, lágrimas sagradas, piedras de la memoria, corazones de dragón, cenizas perdidas, lágrimas larvarias, raíces mortuorias, bolsas para talismán y llaves de espada) marcan todos los sitios, numerados, con la misma lista debajo (pidió marcar "todos los que existen"). Están en modelo/datos/copias.json, a mano: si hay copias.json para un objeto, su ficha usa eso y no lugares.json.
- Las posiciones de copias.json son las de los archivos del juego, tomadas de EthanShoeDev/elden-ring-compass (packages/data/src/generated, consultado en diciembre de 2026). En unidades de nuestro mapa: x = x del mundo − 7168, y = 16640 − z. Las frases, de la wiki; las cuentas cuadran con 12 lágrimas, 8 piedras, 23 corazones, 15 cenizas, 18 larvarias y 9 raíces.
- Explicaciones traducidas en herramientas/traducciones.json; una frase nueva sin traducir sale en inglés.
- Si se regenera el mapa (generar-mapa.py), subir claymore-mapa-v1 en service-worker.js.

## Pruebas
- La wiki rechaza las imágenes desde una dirección local: probar simulando la dirección de GitHub Pages.
- Sin probar todavía en un iPhone real.
