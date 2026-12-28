"use strict";

/* Claymore · armas, armaduras, hechizos y talismanes de Elden Ring, dónde se consiguen,
   qué le va bien a cada build y el vial de médika milagrosa.
   Los .json juntan datos del juego, de la wiki y los textos oficiales (ver herramientas/). */

const DANOS = { 0: "Físico", 1: "Magia", 2: "Fuego", 3: "Rayo", 4: "Sagrado" };
const ESTADOS = { 5: "Veneno", 6: "Podredumbre", 7: "Sangrado", 8: "Congelación", 9: "Sueño", 10: "Locura", 11: "Muerte" };
const ATRIBUTOS = { str: "Fuerza", dex: "Destreza", int: "Inteligencia", fai: "Fe", arc: "Arcano" };
const NEGACION = { fis: "Físico", gol: "Golpe", cor: "Tajo", per: "Perforante", mag: "Magia", fue: "Fuego", ray: "Rayo", sag: "Sagrado" };
const RESISTENCIAS = { inm: "Inmunidad", rob: "Robustez", con: "Concentración", vit: "Vitalidad" };
const CACHE_IMAGENES = "claymore-imagenes-v2";

/* categorias: orden fijo; si no se indica, alfabético. consulta/categoria/posicion recuerdan cada pestaña */
const SECCIONES = {
    armas: { nombre: "Armas", buscar: "Arma o escudo..." },
    armaduras: { nombre: "Armaduras", buscar: "Pieza de armadura...", categorias: ["Cabeza", "Pecho", "Brazos", "Piernas"] },
    hechizos: { nombre: "Hechizos", buscar: "Hechizo o encantamiento...", categorias: ["Hechicería", "Encantamiento"] },
    talismanes: { nombre: "Talismanes", buscar: "Talismán...", categorias: [] }
};

/* Lo que no sale en las pestañas pero también tiene ficha */
const APARTE = { lagrimas: {}, afiladores: {} };
const GRUPOS = { ...SECCIONES, ...APARTE };

/* Las tres partes de la barra de abajo */
const ZONAS = {
    objetos: ["Objetos", "M20 4h-4.500L6 13.500 10.500 18 20 8.500ZM4.500 12l7.500 7.500M8 16l-4.500 4.500"],
    builds: ["Builds", "M12 2.500 21.500 12 12 21.500 2.500 12ZM12 8l4 4-4 4-4-4Z"],
    vial: ["Vial", "M9.500 3h5M10.500 3v6l-4.700 7.200A3 3 0 0 0 8.300 21h7.400a3 3 0 0 0 2.500-4.800L13.500 9V3M7.500 15h9"]
};

const $ = id => document.getElementById(id);
let curvas = {};
let actual = "armas";
let zona = "objetos";
let builds = null;
let elegida = "sangrado"; // la build que se está mirando
let frasco = null; // el vial, sin lágrimas
const vistas = {}; // pantallas de builds y vial ya montadas
const posiciones = {}; // y por dónde iba cada una

/* "Rivers of Blood" y "rivers-of blood" deben ser lo mismo */
function clave(texto) {
    return texto.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

function crearBoton(clase, texto, alPulsar) {
    const boton = crear("button", clase, texto);
    boton.type = "button";
    boton.onclick = alPulsar;
    return boton;
}

function imagen(ficha, perezosa) {
    const hueco = () => crear("div", "sin-imagen", "◆");
    if (!ficha.img) return hueco();

    const img = crear("img");
    img.alt = ficha.n;
    if (perezosa) img.loading = "lazy";
    img.onerror = () => {
        img.replaceWith(hueco());
        /* La caché no puede distinguir un fallo de una imagen buena: se borra para volver a pedirla */
        window.caches?.open(CACHE_IMAGENES).then(cache => cache.delete(ficha.img)).catch(() => {});
    };
    img.src = ficha.img;
    return img;
}

/* ---------- Lista ---------- */

function coincidencias(seccion, consulta, categoria = "Todas") {
    const lista = SECCIONES[seccion].fichas.filter(a =>
        (categoria === "Todas" || a.c === categoria) && a.claves.some(k => k.includes(consulta)));

    /* Primero las que empiezan por lo escrito */
    const empieza = a => a.claves.some(k => k.startsWith(consulta));
    return consulta ? lista.sort((a, b) => empieza(b) - empieza(a)) : lista;
}

/* Cada tarjeta se crea una sola vez: así escribir en el buscador no recarga las imágenes */
function tarjeta(seccion, ficha) {
    if (!ficha.tarjeta) {
        ficha.tarjeta = crearBoton("objeto", undefined, () => abrir(seccion, ficha));
        ficha.tarjeta.append(imagen(ficha, true), crear("span", "", ficha.n));
    }
    return ficha.tarjeta;
}

function pintarLista() {
    const s = SECCIONES[actual];
    const consulta = clave(s.consulta);
    const lista = coincidencias(actual, consulta, s.categoria);

    $("contador").textContent = lista.length === 1 ? "1 resultado" : `${lista.length} resultados`;
    $("rejilla").replaceChildren(...lista.map(ficha => tarjeta(actual, ficha)));

    /* Lo mismo en las otras pestañas, por si se busca en la que no es */
    const otras = !consulta ? [] : Object.keys(SECCIONES)
        .filter(id => id !== actual)
        .map(id => [id, coincidencias(id, consulta).length])
        .filter(([, total]) => total);

    $("otras").replaceChildren(...otras.map(([id, total]) =>
        crearBoton("categoria", `${total} en ${SECCIONES[id].nombre} →`, () => {
            SECCIONES[id].consulta = s.consulta;
            SECCIONES[id].categoria = "Todas";
            SECCIONES[id].posicion = 0;
            cambiarSeccion(id);
        })));
}

function pintarCategorias() {
    const s = SECCIONES[actual];
    const nombres = s.categorias ?? [...new Set(s.fichas.map(a => a.c))].sort((a, b) => a.localeCompare(b, "es"));

    $("categorias").replaceChildren(...(nombres.length ? ["Todas", ...nombres] : []).map(nombre => {
        const boton = crearBoton("categoria", nombre, () => {
            s.categoria = nombre;
            s.posicion = 0;
            for (const otro of $("categorias").children) otro.classList.toggle("activa", otro === boton);
            pintarLista();
        });
        boton.classList.toggle("activa", nombre === s.categoria);
        return boton;
    }));
}

/* ---------- Piezas de una ficha ---------- */

function apartado(titulo, ...contenido) {
    const seccion = crear("section", "bloque");
    seccion.append(crear("h2", "", titulo), ...contenido);
    return seccion;
}

/* Lista de filas "nombre ........ valor" */
function filas(pares, clase = "") {
    const lista = crear("dl", `filas ${clase}`);
    for (const [nombre, valor] of pares) {
        const fila = crear("div", "fila");
        fila.append(crear("dt", "", nombre), crear("dd", "", valor));
        lista.append(fila);
    }
    return lista;
}

/* columnas: [{ titulo, clase, valores }]. Las filas sin ningún valor se ven atenuadas */
function tabla(nombres, claves, columnas) {
    const elemento = crear("table", "tabla");
    const titulos = crear("tr");
    titulos.append(crear("td"), ...columnas.map(c => {
        const th = crear("th", "", c.titulo);
        th.scope = "col";
        return th;
    }));
    const cabeza = crear("thead");
    cabeza.append(titulos);

    const cuerpo = crear("tbody");
    for (const k of claves) {
        const fila = crear("tr");
        const nombre = crear("th", "", nombres[k]);
        nombre.scope = "row";
        fila.append(nombre, ...columnas.map(c => crear("td", c.clase, c.valores[k] || "–")));
        fila.classList.toggle("vacia", !columnas.some(c => c.valores[k]));
        cuerpo.append(fila);
    }
    elemento.append(cabeza, cuerpo);
    return elemento;
}

/* Pares [nombre, valor] en el orden de "nombres", solo de los datos que existen y no son cero */
function nombrar(valores, nombres, conCeros = false) {
    return Object.entries(nombres)
        .filter(([k]) => valores[k] !== undefined && (conCeros || valores[k]))
        .map(([k, nombre]) => [nombre, valores[k]]);
}

function texto(titulo, contenido, nota) {
    const seccion = apartado(titulo, crear("p", "descripcion", contenido));
    if (nota) seccion.append(crear("p", "nota", nota));
    return seccion;
}

function cabecera(ficha, tipo) {
    const hero = crear("section", "hero");
    hero.append(imagen(ficha), crear("h1", "", ficha.n));
    if (ficha.en && ficha.en !== ficha.n) hero.append(crear("p", "original", ficha.en));
    hero.append(crear("div", "filo"), crear("p", "tipo", ficha.dlc ? `${tipo} (contenido del DLC)` : tipo));
    return hero;
}

function descripcion(ficha) {
    return ficha.txt
        ? [texto("Descripción", ficha.txt, ficha.es ? "" : "Sin texto oficial en español: se muestra en inglés.")]
        : [];
}

/* ---------- Dónde se consigue ----------
   Las explicaciones y los lugares están en lugares.json; el mapa, troceado en mapa/.
   Las posiciones se miden en unidades del mapa original (9645 x 9119). */

const MAPA = { ancho: 9645, alto: 9119, trozo: 1024 };
const ZOOMS = [0.1, 0.22, 0.45]; // pasos de + y − (px por unidad), además del mapa entero
const RADIO_ZONA = 420; // círculo de las posiciones aproximadas
const CAPAS = { superficie: "Superficie", subsuelo: "Subsuelo" };

/* Un dibujo por tipo de sitio, en una rejilla de 24 x 24 */
const SITIOS = {
    cueva: ["Cueva", "M2 20C3 11 7 4 12 4s9 7 10 16ZM8 20c0-5 1.5-8 4-8s4 3 4 8"],
    catacumbas: ["Catacumbas", "M5 21V10a7 7 0 0 1 14 0v11M3 21h18M12 7v9M9 10h6"],
    tunel: ["Túnel o mina", "M4 9c5-6 11-6 16 0M12 5v1M13 6 6 20M11 6l7 14"],
    iglesia: ["Iglesia", "M12 2v6M9.5 4.500h5M5 21v-9l7-5 7 5v9ZM10 21v-4a2 2 0 0 1 4 0v4"],
    ruinas: ["Ruinas", "M3 21h18M6 21V6l2 2 2-3v16M15 21v-9l2-1 2 2v8"],
    cabana: ["Cabaña", "M3 11 12 4l9 7M5 10v11h14V10M10 21v-6h4v6"],
    pueblo: ["Aldea o pueblo", "M2 21v-8l5-4 5 4v8ZM12 21V9l5-5 5 5v12H12M7 21v-4M17 21v-5"],
    torre: ["Torre", "M7 21V9L5 7V3h3v2h2.500V3h3v2H16V3h3v4l-2 2v12ZM12 12v3M5 21h14"],
    castillo: ["Castillo o fortaleza", "M3 21V7h2V4h2v3h2v5h6V7h2V4h2v3h2v14ZM10 21v-4a2 2 0 0 1 4 0v4"],
    carcel: ["Cárcel eterna", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 4.500v15M12 3v18M16 4.500v15"],
    arbol: ["Árbol Áureo pequeño", "M12 21v-9M12 16l-4-4M12 14l4-4M9 21h6M12 12c-5 0-8-2-7-5 0-3 3-5 7-4 4-1 7 1 7 4 1 3-2 5-7 5"],
    coliseo: ["Coliseo", "M3 21V9c2-6 16-6 18 0v12ZM3 13h18M7 21v-4a1.500 1.500 0 0 1 3 0v4M14 21v-4a1.500 1.500 0 0 1 3 0v4"],
    airelibre: ["Al aire libre", "M6 22V3M6 4h13l-4 4.500 4 4.500H6M3 22h7"]
};

let lugares = { lugares: {}, objetos: {} };

function icono(tipo) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const trazo = document.createElementNS(svg.namespaceURI, "path");
    trazo.setAttribute("d", SITIOS[tipo][1]);
    svg.append(trazo);
    return svg;
}

const porcentaje = (valor, total) => `${valor / total * 100}%`;

/* marcas: [{ capa, x, y, tipo, nombre, aproximada }]. Se arrastra con el dedo como cualquier zona con scroll
   y se amplía pellizcando o con + y − */
function crearMapa(marcas) {
    const vista = crear("div", "mapa-vista");
    const lienzo = crear("div", "mapa-lienzo");
    vista.append(lienzo);
    vista.tabIndex = 0;
    vista.setAttribute("role", "group");
    vista.setAttribute("aria-label", "Mapa");

    let elegida = marcas[0];
    let escala = 0;
    let capa = "";
    const trozos = new Set();

    /* Escala en píxeles de pantalla por unidad del mapa: desde verlo entero hasta el último paso */
    const minima = () => Math.min(vista.clientWidth / MAPA.ancho, vista.clientHeight / MAPA.alto);
    const maxima = ZOOMS[ZOOMS.length - 1];
    const alMinimo = () => escala <= minima() * 1.01;

    /* Solo se piden los trozos que se ven; con el mapa lejos basta la vista general del fondo */
    function pintarTrozos() {
        if (escala * MAPA.ancho <= 1100) return;
        const lado = MAPA.trozo * escala;
        const rango = (desde, largo, total) => {
            const primero = Math.max(0, Math.floor((desde - 60) / lado));
            const ultimo = Math.min(Math.ceil(total / MAPA.trozo) - 1, Math.floor((desde + largo + 60) / lado));
            return Array.from({ length: Math.max(0, ultimo - primero + 1) }, (_, i) => primero + i);
        };
        for (const columna of rango(vista.scrollLeft, vista.clientWidth, MAPA.ancho)) {
            for (const fila of rango(vista.scrollTop, vista.clientHeight, MAPA.alto)) {
                const nombre = `${columna}_${fila}`;
                if (trozos.has(nombre)) continue;
                trozos.add(nombre);
                const x = columna * MAPA.trozo, y = fila * MAPA.trozo;
                const img = crear("img", "mapa-trozo");
                img.alt = "";
                img.draggable = false;
                img.onerror = () => { img.remove(); trozos.delete(nombre); };
                Object.assign(img.style, {
                    left: porcentaje(x, MAPA.ancho), top: porcentaje(y, MAPA.alto),
                    width: porcentaje(Math.min(MAPA.trozo, MAPA.ancho - x), MAPA.ancho),
                    height: porcentaje(Math.min(MAPA.trozo, MAPA.alto - y), MAPA.alto)
                });
                img.src = `mapa/${capa}/${nombre}.webp`;
                lienzo.prepend(img);
            }
        }
    }

    function pintarCapa() {
        if (capa === elegida.capa) return;
        capa = elegida.capa;
        trozos.clear();
        lienzo.style.backgroundImage = `url("mapa/${capa}.webp")`;
        lienzo.replaceChildren(...marcas.filter(m => m.capa === capa).flatMap(marca => {
            const en = { left: porcentaje(marca.x, MAPA.ancho), top: porcentaje(marca.y, MAPA.alto) };
            const pin = crearBoton("pin", undefined, () => elegir(marca));
            pin.setAttribute("aria-label", marca.nombre);
            pin.append(icono(marca.tipo));
            Object.assign(pin.style, en);
            marca.pin = pin;
            if (!marca.aproximada) return [pin];
            const zona = crear("div", "zona");
            Object.assign(zona.style, en, { width: porcentaje(RADIO_ZONA * 2, MAPA.ancho) });
            return [zona, pin];
        }));
    }

    function dimensionar(nueva) {
        escala = Math.min(maxima, Math.max(minima(), nueva));
        lienzo.style.width = `${MAPA.ancho * escala}px`;
        lienzo.style.height = `${MAPA.alto * escala}px`;
        menos.disabled = alMinimo();
        mas.disabled = escala >= maxima * 0.99;
    }

    /* Deja en el centro el punto (x, y) del mapa */
    function colocar(x, y, nueva = escala) {
        dimensionar(nueva);
        vista.scrollLeft = x * escala - vista.clientWidth / 2;
        vista.scrollTop = y * escala - vista.clientHeight / 2;
        pintarTrozos();
    }

    /* Si la marca elegida está a la vista, el zoom va hacia ella; si se ha ido a otro lado, hacia el centro */
    function zoom(paso) {
        const izquierda = vista.scrollLeft / escala, arriba = vista.scrollTop / escala;
        const ancho = vista.clientWidth / escala, alto = vista.clientHeight / escala;
        const aLaVista = elegida.capa === capa && elegida.x >= izquierda && elegida.x <= izquierda + ancho
            && elegida.y >= arriba && elegida.y <= arriba + alto;
        const centro = alMinimo() || aLaVista ? [elegida.x, elegida.y] : [izquierda + ancho / 2, arriba + alto / 2];
        const pasos = [minima(), ...ZOOMS];
        const destino = paso > 0 ? pasos.find(n => n > escala * 1.01) : pasos.reverse().find(n => n < escala * 0.99);
        colocar(...centro, destino ?? escala);
    }

    function elegir(marca) {
        elegida = marca;
        pintarCapa();
        colocar(marca.x, marca.y, !escala || alMinimo() ? ZOOMS[1] : escala);
        for (const m of marcas) {
            m.boton.classList.toggle("activa", m === marca);
            m.boton.setAttribute("aria-pressed", m === marca);
            m.pin?.classList.toggle("activa", m === marca);
        }
    }

    const menos = crearBoton("", "−", () => zoom(-1));
    const mas = crearBoton("", "+", () => zoom(1));
    menos.setAttribute("aria-label", "Alejar el mapa");
    mas.setAttribute("aria-label", "Acercar el mapa");
    const zooms = crear("div", "mapa-zoom");
    zooms.append(mas, menos);

    const leyenda = crear("div", "leyenda");
    leyenda.append(...marcas.map(marca => {
        const textos = crear("span");
        const detalle = [SITIOS[marca.tipo][0], CAPAS[marca.capa].toLowerCase()];
        if (marca.aproximada) detalle.push("zona aproximada");
        textos.append(crear("strong", "", marca.nombre), crear("small", "", detalle.join(", ")));
        marca.boton = crearBoton("sitio", undefined, () => elegir(marca));
        marca.boton.append(icono(marca.tipo), textos);
        return marca.boton;
    }));

    vista.addEventListener("scroll", pintarTrozos, { passive: true });

    /* Con ratón se arrastra igual que con el dedo */
    let agarre = null;
    vista.addEventListener("pointerdown", e => {
        if (e.pointerType !== "mouse" || e.target.closest("button")) return;
        agarre = { x: e.clientX + vista.scrollLeft, y: e.clientY + vista.scrollTop };
        vista.setPointerCapture(e.pointerId);
    });
    vista.addEventListener("pointermove", e => {
        if (!agarre) return;
        vista.scrollLeft = agarre.x - e.clientX;
        vista.scrollTop = agarre.y - e.clientY;
    });
    for (const fin of ["pointerup", "pointercancel"]) vista.addEventListener(fin, () => { agarre = null; });

    /* Pellizco: el punto del mapa que queda entre los dos dedos los sigue mientras se separan o juntan */
    let pellizco = null;
    const dosDedos = ({ touches: [a, b] }) => ({
        separacion: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2
    });
    vista.addEventListener("touchstart", e => {
        if (e.touches.length !== 2) return;
        const { separacion, x, y } = dosDedos(e);
        const marco = lienzo.getBoundingClientRect();
        pellizco = { separacion, escala, x: (x - marco.left) / escala, y: (y - marco.top) / escala };
    }, { passive: true });
    vista.addEventListener("touchmove", e => {
        if (!pellizco || e.touches.length !== 2) return;
        e.preventDefault();
        const { separacion, x, y } = dosDedos(e);
        const marco = vista.getBoundingClientRect();
        dimensionar(pellizco.escala * separacion / pellizco.separacion);
        vista.scrollLeft = pellizco.x * escala - (x - marco.left - vista.clientLeft);
        vista.scrollTop = pellizco.y * escala - (y - marco.top - vista.clientTop);
        pintarTrozos();
    }, { passive: false });
    for (const fin of ["touchend", "touchcancel"]) {
        vista.addEventListener(fin, e => { if (e.touches.length < 2) pellizco = null; });
    }

    /* El tamaño no se sabe hasta que el mapa está en la página (y cambia al girar el móvil) */
    let ancho = 0;
    new ResizeObserver(() => {
        if (!vista.clientWidth || vista.clientWidth === ancho) return;
        ancho = vista.clientWidth;
        elegir(elegida);
    }).observe(vista);

    const caja = crear("div", "mapa");
    caja.append(vista, zooms);
    return [caja, leyenda];
}

/* Las marcas de una ficha, sin repetir sitio */
function marcasDe(entradas) {
    const marcas = new Map();
    for (const [, , , sitio, aproximado] of entradas) {
        if (!sitio) continue;
        const [capa, x, y, tipo, nombre] = lugares.lugares[sitio];
        const anterior = marcas.get(sitio);
        marcas.set(sitio, { capa, x, y, tipo, nombre, aproximada: Boolean(aproximado) && (anterior?.aproximada ?? true) });
    }
    /* Primero los sitios concretos */
    return [...marcas.values()].sort((a, b) => a.aproximada - b.aproximada);
}

/* "Lo suelta un enemigo" pasa a decir cuál, cuando la wiki lo dice */
function encabezado(tipo, enemigos = []) {
    if (!enemigos.length) return tipo;
    const varios = enemigos.length > 1;
    const verbo = varios ? "Lo sueltan" : "Lo suelta";
    return `${tipo.startsWith("A veces") ? "A veces " + verbo.toLowerCase() : verbo}: ${enemigos.join(" / ")}`;
}

function dondeConseguirlo(ficha) {
    const entradas = lugares.objetos[`${ficha.seccion}/${ficha.id}`];
    if (!entradas) return [];
    const nombrado = t => t.replaceAll("@", ficha.n);
    const seccion = apartado("Dónde se consigue");

    const marcas = marcasDe(entradas);
    if (marcas.length) seccion.append(...crearMapa(marcas), crear("p", "nota", "La marca señala el lugar, no el punto exacto del objeto."));

    for (const [tipo, donde, lineas, , , enemigos] of entradas) {
        const via = crear("div", "via");
        via.append(crear("h3", "", encabezado(tipo, enemigos)));
        if (donde) via.append(crear("p", "via-donde", nombrado(donde)));
        const lista = crear("ul");
        for (const [nivel, frase, traducida] of lineas) {
            const paso = crear("li", nivel ? "sub" : "", nombrado(frase));
            if (!traducida) paso.lang = "en";
            lista.append(paso);
        }
        via.append(lista);
        seccion.append(via);
    }
    if (!marcas.length && ficha.dlc) seccion.append(crear("p", "nota", "El mapa no cubre las zonas del DLC."));
    return [seccion];
}

/* ---------- Armas: poder de hechizo (báculos y sellos) ---------- */

/* Los atributos que escribe la persona se recuerdan en el móvil */
let atributos = {};
try {
    atributos = JSON.parse(localStorage.getItem("claymore-atributos")) || {};
} catch {
    atributos = {};
}

/* 100 + escalado de cada atributo; si falta algún requisito, el juego lo deja en 60 */
function poderHechizo(arma, { curva, esc }) {
    const usados = Object.keys(esc);
    if (usados.some(a => atributos[a] < (arma.r[a] || 0))) return 60;
    return Math.floor(100 * usados.reduce((total, a) => total + curvas[curva][atributos[a]] * esc[a], 1));
}

function bloqueHechizo(arma, hechizo) {
    const lista = filas([["Poder de hechizo", ""]]);
    const resultado = lista.querySelector("dd");
    lista.firstChild.classList.add("total");
    const actualizar = () => { resultado.textContent = poderHechizo(arma, hechizo); };

    for (const a of Object.keys(hechizo.esc)) {
        atributos[a] ??= Math.max(arma.r[a] || 0, 40);
        const fila = crear("div", "fila");
        const campo = crear("input");
        Object.assign(campo, { type: "number", inputMode: "numeric", min: 1, max: 99, value: atributos[a], id: `tu-${a}` });
        campo.oninput = () => {
            const valor = Math.trunc(Number(campo.value));
            if (valor < 1 || valor > 99) return;
            atributos[a] = valor;
            try { localStorage.setItem("claymore-atributos", JSON.stringify(atributos)); } catch {}
            actualizar();
        };
        /* Si se deja vacío o fuera de rango, vuelve el último valor válido */
        campo.onblur = () => { campo.value = atributos[a]; };
        const etiqueta = crear("label", "", `Tu ${ATRIBUTOS[a]}`);
        etiqueta.htmlFor = campo.id;
        fila.append(etiqueta, campo);
        lista.append(fila);
    }

    actualizar();
    return apartado("Con tus atributos", lista);
}

/* ---------- Fichas ---------- */

/* Lo primero que hay que saber: qué pide el arma y con qué escala */
function requisitosArma(arma, datos) {
    const seccion = apartado("Requisitos y escalado", tabla(ATRIBUTOS, Object.keys(ATRIBUTOS), [
        { titulo: "Necesario", clase: "", valores: arma.r },
        { titulo: "Escalado", clase: "escala", valores: datos.s }
    ]));
    if (!nombrar(arma.r, ATRIBUTOS).length) seccion.append(crear("p", "nota", "No necesita ningún atributo."));
    if (!nombrar(datos.s, ATRIBUTOS).length) seccion.append(crear("p", "nota", "No escala con ningún atributo."));
    return seccion;
}

/* Ataque y bloqueo en una sola tabla, como en el menú del juego */
function combate(arma, datos, escudo) {
    const columnas = [{ titulo: "Ataque", clase: "", valores: datos.d }];
    if (arma.bloqueo) columnas.push({ titulo: "Bloqueo", clase: "", valores: arma.bloqueo });
    /* En los escudos importa más lo que paran */
    if (escudo) columnas.reverse();
    const tipos = Object.keys(DANOS).filter(k => columnas.some(c => c.valores[k]));

    const resto = [];
    if (arma.aguante !== undefined) resto.push(["Estabilidad", arma.aguante]);
    if (arma.crit && !escudo) resto.push(["Crítico", arma.crit]);
    if (arma.peso !== undefined) resto.push(["Peso", arma.peso]);

    const seccion = apartado(escudo ? "Defensa y ataque" : "Ataque y defensa", tabla(DANOS, tipos, columnas), filas(resto));
    if (arma.bloqueo && datos === arma.tope) seccion.append(crear("p", "nota", "El bloqueo es el del arma sin mejorar."));
    return seccion;
}

function fichaArma(arma) {
    const escudo = arma.c.toLowerCase().includes("escudo");
    const mejora = crear("div", "mejora");
    const variable = crear("div");
    const botones = [["Sin mejorar", "base"], [`Mejorada +${arma.max}`, "tope"]].map(([nombre, nivel]) => {
        const boton = crearBoton("", nombre, () => {
            botones.forEach(b => b.classList.toggle("activa", b === boton));
            const datos = arma[nivel];
            const bloques = [requisitosArma(arma, datos)];
            if (datos.h) bloques.push(bloqueHechizo(arma, datos.h));
            bloques.push(combate(arma, datos, escudo));
            const estados = nombrar(datos.e, ESTADOS);
            if (estados.length) bloques.push(apartado("Efectos pasivos", filas(estados)));
            variable.replaceChildren(...bloques);
        });
        return boton;
    });
    mejora.append(...botones);
    botones[0].click();

    return [cabecera(arma, arma.c), mejora, variable, ...dondeConseguirlo(arma), ...descripcion(arma)];
}

function fichaArmadura(pieza) {
    const resistencias = nombrar(pieza.res, RESISTENCIAS, true);
    if (pieza.eq !== undefined) resistencias.push(["Aplomo", pieza.eq]);
    if (pieza.peso !== undefined) resistencias.push(["Peso", pieza.peso]);

    const piezas = [cabecera(pieza, pieza.c),
        apartado("Negación de daños", filas(nombrar(pieza.neg, NEGACION, true), "dos columnas")),
        apartado("Resistencia", filas(resistencias, "dos"))];
    if (pieza.ef) piezas.push(texto("Efecto", pieza.ef));
    return [...piezas, ...dondeConseguirlo(pieza), ...descripcion(pieza)];
}

function fichaHechizo(hechizo) {
    const coste = nombrar(hechizo, { pc: "PC", ag: "Resistencia", ran: "Ranuras" }, true);
    /* Algunos cuestan una cantidad al lanzar y otra al mantener: "36 (4)" */
    const doble = coste.some(([, v]) => typeof v === "string");

    const piezas = [cabecera(hechizo, hechizo.c),
        apartado("Requisitos", tabla(ATRIBUTOS, ["int", "fai", "arc"], [{ titulo: "Necesario", clase: "", valores: hechizo.r }])),
        apartado("Coste", filas(coste))];
    if (doble) piezas.at(-1).append(crear("p", "nota", "La cifra entre paréntesis es el coste mientras se mantiene."));
    if (hechizo.ef) piezas.push(texto("Efecto", hechizo.ef));
    return [...piezas, ...dondeConseguirlo(hechizo), ...descripcion(hechizo)];
}

function fichaTalisman(talisman) {
    const piezas = [cabecera(talisman, "Talismán")];
    if (talisman.ef) piezas.push(texto("Efecto", talisman.ef));
    if (talisman.peso !== undefined) piezas.push(apartado("Equipo", filas([["Peso", talisman.peso]])));
    return [...piezas, ...dondeConseguirlo(talisman), ...descripcion(talisman)];
}

const PINTAR = {
    armas: fichaArma, armaduras: fichaArmadura, hechizos: fichaHechizo, talismanes: fichaTalisman,
    lagrimas: fichaLagrima, afiladores: fichaAfilador
};

/* ---------- Fichas del vial y de las hojas de afilar ---------- */

const duracion = s => s === null ? "Hasta que mueres" : s === 0 ? "Al instante" : s % 60 ? `${s} segundos` : `${s / 60} minutos`;

function fichaLagrima(lagrima) {
    /* El propio vial comparte ficha, pero no se mezcla consigo mismo */
    if (lagrima === frasco) return fichaAfilador(frasco);

    const efecto = texto("Efecto", lagrima.cifra, `Dura: ${duracion(lagrima.dur).toLowerCase()}.`);
    if (lagrima.dlc) efecto.querySelector("p").lang = "en";
    if (lagrima.copias) efecto.append(crear("p", "nota", "En el juego hay dos: puedes mezclar las dos a la vez."));

    const boton = crearBoton("ancho", "", () => {
        ponerOQuitar(lagrima.id);
        rotular();
    });
    const rotular = () => {
        const cuantas = vial.filter(id => id === lagrima.id).length;
        boton.textContent = sePuedeAnadir(lagrima.id)
            ? (cuantas ? "Añadir la segunda al vial" : "Añadir a mi vial")
            : "Quitar de mi vial";
    };
    rotular();

    return [cabecera(lagrima, "Lágrima de cristal"), boton, efecto, ...dondeConseguirlo(lagrima), ...descripcion(lagrima)];
}

function fichaAfilador(objeto) {
    const piezas = [cabecera(objeto, objeto === frasco ? "Herramienta" : "Para cambiar la afinidad de las armas")];
    if (objeto.ef) piezas.push(texto("Efecto", objeto.ef));
    return [...piezas, ...dondeConseguirlo(objeto), ...descripcion(objeto)];
}

/* ---------- Filas con nota ---------- */

/* Imagen, nombre y una línea que dice qué aporta */
function linea(ficha, nota) {
    const boton = crearBoton("linea", undefined, () => abrir(ficha.seccion, ficha));
    const textos = crear("span");
    const nombre = crear("strong", "", ficha.n);
    if (ficha.dlc) nombre.append(" ", crear("em", "dlc", "DLC"));
    const frase = crear("small", "", nota || ficha.cifra || ficha.ef || "");
    /* Lo del DLC viene en inglés; las notas propias, no */
    if (!nota && ficha.dlc) frase.lang = "en";
    textos.append(nombre, frase);
    boton.append(imagen(ficha, true), textos);
    return boton;
}

/* Tarjetas propias: las de las listas no pueden estar en dos sitios a la vez */
function cuadricula(seccion, lista) {
    const rejilla = crear("div", "rejilla");
    rejilla.append(...lista.map(ficha => {
        const boton = crearBoton("objeto", undefined, () => abrir(seccion, ficha));
        boton.append(imagen(ficha, true), crear("span", "", ficha.n));
        return boton;
    }));
    return rejilla;
}

function titular(titulo, frase) {
    const hero = crear("div", "titular");
    hero.append(crear("h1", "", titulo), crear("div", "filo"), crear("p", "", frase));
    return hero;
}

/* ---------- Builds ---------- */

/* Las que ya traen el daño o el estado, y las que la wiki señala aparte */
function armasDe(build) {
    const [tabla, k] = build.estado ? ["e", build.estado] : ["d", build.dano];
    return SECCIONES.armas.fichas.filter(a => a.base[tabla]?.[k] || a.id in (build.armas ?? {}));
}

function pintarBuild(build) {
    const armas = armasDe(build);
    const notas = build.armas ?? {};
    const partes = []; // [rótulo corto, sección]

    const propias = armas.filter(a => !(a.id in notas));
    const sueltas = armas.filter(a => a.id in notas);
    if (armas.length) {
        const seccion = apartado("Armas y escudos");
        if (propias.length) {
            seccion.append(crear("p", "nota", "Ya lo hacen de serie."), cuadricula("armas", propias));
        }
        seccion.append(...sueltas.map(a => linea(a, notas[a.id])));
        partes.push([`Armas ${armas.length}`, seccion]);
    }

    if (build.afinidad) {
        const [nombre, hoja] = build.afinidad;
        const otras = SECCIONES.armas.fichas.filter(a => builds.afinables.has(a.id) && !armas.includes(a));
        const herramientas = ["whetstoneknife", hoja].map(id => APARTE.afiladores.fichas.find(f => f.id === id));
        const seccion = apartado("Se lo puedes poner",
            crear("p", "explica", `Con estas dos cosas, en un lugar de gracia, puedes dar afinidad ${nombre} a muchas armas.`),
            ...herramientas.map(h => linea(h, h.ef)));

        /* Son más de doscientas: van plegadas y ordenadas por tipo, y se montan al abrirlas */
        const plegado = crear("details", "plegado");
        plegado.append(crear("summary", "", `Ver las ${otras.length} armas que admiten la afinidad`));
        plegado.addEventListener("toggle", () => {
            if (!plegado.open || plegado.childElementCount > 1) return;
            const tipos = [...new Set(otras.map(a => a.c))].sort((a, b) => a.localeCompare(b, "es"));
            plegado.append(...tipos.flatMap(tipo =>
                [crear("h3", "", tipo), cuadricula("armas", otras.filter(a => a.c === tipo))]));
        });
        seccion.append(plegado);
        partes.push(["Con afinidad", seccion]);
    }

    for (const [grupo, titulo, rotulo] of [["armaduras", "Armaduras", "Armaduras"], ["talismanes", "Talismanes", "Talismanes"],
        ["hechizos", "Hechizos y encantamientos", "Hechizos"], ["lagrimas", "Lágrimas del vial", "Lágrimas"]]) {
        const lista = GRUPOS[grupo].fichas.filter(f => f.id in build[grupo]);
        if (!lista.length) continue;
        partes.push([`${rotulo} ${lista.length}`, apartado(titulo, ...lista.map(f => linea(f, build[grupo][f.id])))]);
    }

    const saltos = crear("div", "saltos");
    saltos.append(...partes.map(([rotulo, seccion]) =>
        crearBoton("", rotulo, () => seccion.scrollIntoView({ behavior: "smooth", block: "start" }))));

    const vista = crear("div");
    vista.append(titular(build.n, build.frase), saltos, ...partes.map(([, seccion]) => seccion),
        crear("p", "nota final", "No salen las cosas que solo protegen de este daño o estado."));
    return vista;
}

function mostrarBuilds(id) {
    const build = builds.builds.find(b => b.id === id) ?? builds.builds.find(b => b.id === elegida);
    elegida = build.id;

    if (!vistas.menu) {
        vistas.menu = crear("div", "elegir");
        vistas.menu.setAttribute("role", "group");
        vistas.menu.setAttribute("aria-label", "Tipo de build");
        vistas.menu.append(...builds.builds.map(b => {
            const boton = crearBoton("categoria", b.n, () => {
                if (b.id === elegida) return;
                guardarPosicion();
                posiciones[`builds/${b.id}`] = 0;
                history.replaceState(history.state, "", `#builds/${b.id}`);
                mostrar();
            });
            boton.dataset.id = b.id;
            return boton;
        }));
    }
    for (const boton of vistas.menu.children) {
        boton.classList.toggle("activa", boton.dataset.id === elegida);
        boton.setAttribute("aria-pressed", boton.dataset.id === elegida);
    }

    vistas[elegida] ??= pintarBuild(build);
    $("zona").replaceChildren(vistas.menu, vistas[elegida]);
}

/* ---------- Vial ---------- */

/* Las dos lágrimas elegidas se recuerdan en el móvil */
let vial = [];
try {
    const guardado = JSON.parse(localStorage.getItem("claymore-vial"));
    if (Array.isArray(guardado)) vial = guardado.slice(0, 2);
} catch {}

const lagrima = id => APARTE.lagrimas.fichas.find(f => f.id === id);
const copias = id => vial.filter(otra => otra === id).length;

/* Cabe otra si no está ya (o quedan ejemplares) y hay hueco; si está llena, sale la más antigua */
const sePuedeAnadir = id => copias(id) < (lagrima(id).copias ?? 1) && (vial.length < 2 || !copias(id));

function ponerOQuitar(id) {
    if (sePuedeAnadir(id)) vial = [...vial, id].slice(-2);
    else vial.splice(vial.lastIndexOf(id), 1);
    guardarVial();
}

function guardarVial() {
    try { localStorage.setItem("claymore-vial", JSON.stringify(vial)); } catch {}
    vistas.actualizarVial?.();
}

function pintarVial() {
    const vista = crear("div");
    const huecos = crear("div", "mezcla");
    const resultado = crear("div", "resultado");
    resultado.setAttribute("aria-live", "polite");
    const mas = []; // [botón, lágrima]

    vistas.actualizarVial = () => {
        huecos.replaceChildren(...[0, 1].map(i => {
            const puesta = vial[i] && lagrima(vial[i]);
            const hueco = crearBoton(puesta ? "hueco" : "hueco vacio", undefined, () => {
                if (!puesta) return lista.scrollIntoView({ behavior: "smooth", block: "start" });
                vial.splice(i, 1);
                guardarVial();
            });
            if (puesta) {
                hueco.append(imagen(puesta), crear("span", "", puesta.n), crear("small", "", "Tocar para quitar"));
            } else {
                hueco.append(crear("div", "sin-imagen", "+"), crear("span", "", "Elegir lágrima"));
            }
            return hueco;
        }));

        resultado.replaceChildren(...[...new Set(vial)].map(id => {
            const l = lagrima(id);
            const efecto = crear("div", "via");
            const frase = crear("p", "", l.cifra);
            if (l.dlc) frase.lang = "en";
            efecto.append(crear("h3", "", copias(id) > 1 ? `${l.n} (las dos)` : l.n), frase,
                crear("p", "via-donde", `Dura: ${duracion(l.dur).toLowerCase()}`));
            return efecto;
        }));
        if (!vial.length) resultado.append(crear("p", "nota", "Elige dos lágrimas para ver qué hace tu mezcla. Se guarda en el móvil."));

        for (const [boton, l] of mas) {
            const anade = sePuedeAnadir(l.id);
            boton.textContent = anade ? "+" : "✓";
            boton.classList.toggle("puesta", copias(l.id) > 0);
            boton.setAttribute("aria-label", `${anade ? "Añadir al vial" : "Quitar del vial"}: ${l.n}`);
        }
    };

    const lista = crear("div", "lagrimas");
    for (const grupo of new Set(APARTE.lagrimas.fichas.map(f => f.c))) {
        lista.append(apartado(grupo, ...APARTE.lagrimas.fichas.filter(f => f.c === grupo).map(l => {
            const boton = crearBoton("anadir", "+", () => ponerOQuitar(l.id));
            mas.push([boton, l]);
            const fila = crear("div", "con-boton");
            fila.append(linea(l), boton);
            return fila;
        })));
    }

    vista.append(titular(frasco.n, "Mezcla dos lágrimas en un lugar de gracia. Se gasta de un trago y se rellena al descansar."),
        linea(frasco, "Dónde se consigue el vial"),
        apartado("Tu mezcla", huecos, resultado), lista);
    vistas.actualizarVial();
    return vista;
}

/* ---------- Navegación ----------
   La dirección es #seccion, #seccion/objeto, #builds/tipo o #vial, así funciona el gesto "atrás" del móvil. */

let volviendo = false;
let enFicha = false;
let pantalla = ""; // la de builds o vial que se está viendo

/* Guarda por dónde iba la lista antes de salir de ella */
function guardarPosicion() {
    if (enFicha) return;
    if (zona === "objetos") SECCIONES[actual].posicion = window.scrollY;
    else posiciones[pantalla] = window.scrollY;
}

function abrir(seccion, ficha) {
    guardarPosicion();
    $("buscador").blur();
    /* La ficha se queda en la parte de la app desde la que se abre */
    history.pushState({ desdeLista: true, zona }, "", `#${seccion}/${ficha.id}`);
    mostrar();
}

const inicioDe = parte => parte === "objetos" ? actual : parte;

function volverALista() {
    if (history.state?.desdeLista) {
        if (!volviendo) history.back();
        volviendo = true;
    } else {
        history.replaceState(null, "", `#${inicioDe(zona)}`);
        mostrar();
    }
}

function cambiarSeccion(seccion) {
    guardarPosicion();
    history.replaceState(null, "", `#${seccion}`);
    mostrar();
}

/* Pinta lo que diga la dirección */
function mostrar() {
    volviendo = false;
    const [seccion, id] = location.hash.slice(1).split("/");
    const grupo = Object.hasOwn(GRUPOS, seccion) ? GRUPOS[seccion] : undefined;
    /* El vial tiene ficha, pero no sale entre las lágrimas */
    const ficha = !id ? undefined : grupo?.fichas?.find(a => a.id === id)
        ?? (seccion === "lagrimas" && frasco?.id === id ? frasco : undefined);

    if (builds && (seccion === "builds" || seccion === "vial")) zona = seccion;
    else if (ficha) zona = history.state?.zona ?? { lagrimas: "vial", afiladores: "builds" }[seccion] ?? "objetos";
    else zona = "objetos";
    if (zona === "objetos") actual = Object.hasOwn(SECCIONES, seccion) ? seccion : actual;
    enFicha = Boolean(ficha);

    const objetos = zona === "objetos";
    for (const boton of $("pestanas").children) {
        boton.classList.toggle("activa", boton.dataset.seccion === actual);
    }
    for (const boton of $("barra").children) {
        boton.classList.toggle("activa", boton.dataset.zona === zona);
        boton.setAttribute("aria-current", boton.dataset.zona === zona ? "page" : "false");
    }
    $("pestanas").hidden = !objetos;
    $("formulario").hidden = !objetos;
    $("buscador").placeholder = SECCIONES[actual].buscar;
    $("buscador").value = SECCIONES[actual].consulta;
    $("listado").hidden = enFicha || !objetos;
    $("zona").hidden = enFicha || objetos;
    $("ficha").hidden = !enFicha;
    $("atras").hidden = !enFicha;
    $("fondo").style.backgroundImage = ficha?.img ? `url("${ficha.img}")` : "";

    if (ficha) {
        $("ficha").replaceChildren(...PINTAR[seccion](ficha));
        window.scrollTo(0, 0);
        return;
    }

    if (objetos) {
        pintarCategorias();
        pintarLista();
        window.scrollTo(0, SECCIONES[actual].posicion);
        return;
    }

    if (zona === "builds") {
        mostrarBuilds(id);
        pantalla = `builds/${elegida}`;
    } else {
        vistas.vial ??= pintarVial();
        vistas.actualizarVial();
        $("zona").replaceChildren(vistas.vial);
        pantalla = "vial";
    }
    window.scrollTo(0, posiciones[pantalla] ?? 0);
}

/* Barra de abajo: tocar la parte en la que se está lleva a su principio */
function irA(parte) {
    if (parte !== zona) return cambiarSeccion(inicioDe(parte));
    if (enFicha) volverALista();
    else window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Arranque ---------- */

/* Si falla, la app funciona igual, sin el apartado de dónde se consigue */
async function cargarLugares() {
    try {
        const respuesta = await fetch("lugares.json");
        if (respuesta.ok) lugares = await respuesta.json();
    } catch (error) {
        console.error(error);
    }
}

/* Builds y vial: si fallan, quedan los objetos */
async function cargarBuilds() {
    try {
        const [datos, lagrimas] = await Promise.all(["builds.json", "lagrimas.json"].map(async fichero => {
            const respuesta = await fetch(fichero);
            if (!respuesta.ok) throw new Error(`${fichero}: ${respuesta.status}`);
            return respuesta.json();
        }));
        frasco = { ...lagrimas.vial, seccion: "lagrimas" };
        APARTE.lagrimas.fichas = lagrimas.fichas.map(f => ({ ...f, seccion: "lagrimas" }));
        APARTE.afiladores.fichas = datos.afiladores.map(f => ({ ...f, seccion: "afiladores" }));
        vial = vial.filter(id => APARTE.lagrimas.fichas.some(f => f.id === id));
        builds = { ...datos, afinables: new Set(datos.afinables) };
    } catch (error) {
        console.error(error);
    }
}

async function cargar(id) {
    const respuesta = await fetch(`${id}.json`);
    if (!respuesta.ok) throw new Error(`${id}: ${respuesta.status}`);
    const datos = await respuesta.json();
    if (datos.curvas) curvas = datos.curvas;

    /* Se puede buscar en español o en inglés */
    const fichas = (datos.armas ?? datos.fichas)
        .map(a => ({ ...a, seccion: id, claves: [clave(a.n), clave(a.en || a.n)] }))
        .sort((a, b) => a.n.localeCompare(b.n, "es"));
    Object.assign(SECCIONES[id], { fichas, consulta: "", categoria: "Todas", posicion: 0 });
}

async function iniciar() {
    try {
        await Promise.all([...Object.keys(SECCIONES).map(cargar), cargarLugares(), cargarBuilds()]);
    } catch (error) {
        console.error(error);
        $("estado").textContent = "No se han podido cargar los datos. Revisa la conexión y vuelve a abrir la app.";
        return;
    }

    $("estado").hidden = true;
    history.scrollRestoration = "manual";

    $("barra").replaceChildren(...Object.entries(ZONAS).map(([parte, [nombre, dibujo]]) => {
        const boton = crearBoton("parte", undefined, () => irA(parte));
        boton.dataset.zona = parte;
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        const trazo = document.createElementNS(svg.namespaceURI, "path");
        trazo.setAttribute("d", dibujo);
        svg.append(trazo);
        boton.append(svg, crear("span", "", nombre));
        return boton;
    }));
    $("barra").hidden = !builds;

    $("pestanas").replaceChildren(...Object.entries(SECCIONES).map(([id, s]) => {
        const boton = crearBoton("pestana", s.nombre, () => {
            /* Tocar la pestaña en la que se está lleva al principio de su lista */
            if (id === actual && !enFicha) window.scrollTo({ top: 0, behavior: "smooth" });
            else if (id === actual) volverALista();
            else cambiarSeccion(id);
        });
        boton.dataset.seccion = id;
        return boton;
    }));

    $("buscador").addEventListener("input", () => {
        const s = SECCIONES[actual];
        s.consulta = $("buscador").value;
        s.posicion = 0;
        if (enFicha) volverALista();
        else pintarLista();
    });

    $("formulario").addEventListener("submit", event => {
        event.preventDefault();
        const s = SECCIONES[actual];
        const consulta = clave(s.consulta);
        const [primera] = consulta ? coincidencias(actual, consulta, enFicha ? "Todas" : s.categoria) : [];
        if (primera && !enFicha) abrir(actual, primera);
        else $("buscador").blur();
    });

    $("atras").addEventListener("click", volverALista);
    window.addEventListener("popstate", mostrar);
    mostrar();

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./service-worker.js").catch(console.error);
    }
}

iniciar();

/* El iPhone no hace caso de "user-scalable=no": el pellizco sobre la página se anula aquí */
document.addEventListener("gesturestart", e => e.preventDefault());
