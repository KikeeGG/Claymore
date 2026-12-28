"use strict";

/* Claymore · armas, armaduras, hechizos y talismanes de Elden Ring.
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

const $ = id => document.getElementById(id);
let curvas = {};
let actual = "armas";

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
        ficha.tarjeta = crearBoton("objeto tarjeta", undefined, () => abrir(seccion, ficha));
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

function bloque(titulo, pares, nota) {
    const seccion = crear("section", "bloque tarjeta");
    const rejilla = crear("div", "valores");

    for (const [nombre, valor] of pares) {
        const celda = crear("div", "valor");
        celda.append(crear("strong", "", valor), crear("small", "", nombre));
        rejilla.append(celda);
    }

    /* Hay armas que no escalan o no piden ningún atributo */
    seccion.append(crear("h2", "", titulo), pares.length ? rejilla : crear("p", "descripcion", "Ninguno"));
    if (nota) seccion.append(crear("p", "nota", nota));
    return seccion;
}

/* Pares [nombre, valor] en el orden de "nombres", solo de los datos que existen y no son cero */
function nombrar(valores, nombres, conCeros = false) {
    return Object.entries(nombres)
        .filter(([k]) => valores[k] !== undefined && (conCeros || valores[k]))
        .map(([k, nombre]) => [nombre, valores[k]]);
}

function texto(titulo, contenido, nota) {
    const seccion = crear("section", "bloque tarjeta");
    seccion.append(crear("h2", "", titulo), crear("p", "descripcion", contenido));
    if (nota) seccion.append(crear("p", "nota", nota));
    return seccion;
}

function cabecera(ficha, etiquetas) {
    const hero = crear("section", "hero tarjeta");
    const chips = crear("div", "etiquetas");
    if (ficha.dlc) etiquetas.push("DLC");
    chips.append(...etiquetas.map(t => crear("span", "etiqueta", t)));

    hero.append(imagen(ficha), crear("h1", "", ficha.n));
    if (ficha.en && ficha.en !== ficha.n) hero.append(crear("p", "original", ficha.en));
    hero.append(chips);
    return hero;
}

function descripcion(ficha) {
    return ficha.txt
        ? [texto("DESCRIPCIÓN", ficha.txt, ficha.es ? "" : "Sin texto oficial en español: se muestra en inglés.")]
        : [];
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
    const seccion = crear("section", "bloque tarjeta");
    const resultado = crear("strong", "poder");
    const campos = crear("div", "valores");
    const actualizar = () => { resultado.textContent = poderHechizo(arma, hechizo); };

    for (const a of Object.keys(hechizo.esc)) {
        atributos[a] ??= Math.max(arma.r[a] || 0, 40);
        const etiqueta = crear("label", "valor");
        const campo = crear("input");
        Object.assign(campo, { type: "number", inputMode: "numeric", min: 1, max: 99, value: atributos[a] });
        campo.oninput = () => {
            const valor = Math.trunc(Number(campo.value));
            if (valor < 1 || valor > 99) return;
            atributos[a] = valor;
            try { localStorage.setItem("claymore-atributos", JSON.stringify(atributos)); } catch {}
            actualizar();
        };
        /* Si se deja vacío o fuera de rango, vuelve el último valor válido */
        campo.onblur = () => { campo.value = atributos[a]; };
        etiqueta.append(campo, crear("small", "", `Tu ${ATRIBUTOS[a]}`));
        campos.append(etiqueta);
    }

    actualizar();
    seccion.append(crear("h2", "", "PODER DE HECHIZO"), resultado, campos);
    return seccion;
}

/* ---------- Fichas ---------- */

function fichaArma(arma) {
    const escudo = arma.c.toLowerCase().includes("escudo");
    const etiquetas = [arma.c];
    if (arma.peso !== undefined) etiquetas.push(`Peso ${arma.peso}`);
    if (arma.crit && !escudo) etiquetas.push(`Crítico ${arma.crit}`);

    const mejora = crear("div", "mejora");
    const variable = crear("div");
    const botones = [["Sin mejorar", "base"], [`Mejorada +${arma.max}`, "tope"]].map(([nombre, nivel]) => {
        const boton = crearBoton("", nombre, () => {
            botones.forEach(b => b.classList.toggle("activa", b === boton));
            const datos = arma[nivel];
            const bloques = [bloque("DAÑO BASE", nombrar(datos.d, DANOS))];
            if (datos.h) bloques.unshift(bloqueHechizo(arma, datos.h));
            const estados = nombrar(datos.e, ESTADOS);
            if (estados.length) bloques.push(bloque("EFECTOS", estados));
            bloques.push(bloque("ESCALADO DE ATRIBUTOS", nombrar(datos.s, ATRIBUTOS)));
            variable.replaceChildren(...bloques);
        });
        return boton;
    });
    mejora.append(...botones);
    botones[0].click();

    const piezas = [cabecera(arma, etiquetas), mejora, variable, bloque("ATRIBUTOS NECESARIOS", nombrar(arma.r, ATRIBUTOS))];

    if (arma.bloqueo) {
        const pares = nombrar(arma.bloqueo, DANOS, true);
        if (arma.aguante !== undefined) pares.push(["Estabilidad", arma.aguante]);
        /* En los escudos es lo primero que se quiere ver */
        piezas.splice(escudo ? 1 : 3, 0, bloque("AL BLOQUEAR (SIN MEJORAR)", pares));
    }
    return [...piezas, ...descripcion(arma)];
}

function fichaArmadura(pieza) {
    const etiquetas = [pieza.c];
    if (pieza.peso !== undefined) etiquetas.push(`Peso ${pieza.peso}`);

    const resistencias = nombrar(pieza.res, RESISTENCIAS, true);
    if (pieza.eq !== undefined) resistencias.push(["Aplomo", pieza.eq]);

    const piezas = [cabecera(pieza, etiquetas),
        bloque("NEGACIÓN DE DAÑOS", nombrar(pieza.neg, NEGACION, true)),
        bloque("RESISTENCIA", resistencias)];
    if (pieza.ef) piezas.push(texto("EFECTO", pieza.ef));
    return [...piezas, ...descripcion(pieza)];
}

function fichaHechizo(hechizo) {
    const coste = nombrar(hechizo, { pc: "PC", ag: "Resistencia", ran: "Ranuras" }, true);
    const requisitos = nombrar(hechizo.r, ATRIBUTOS);
    /* Algunos cuestan una cantidad al lanzar y otra al mantener: "36 (4)" */
    const doble = coste.some(([, v]) => typeof v === "string");

    const piezas = [cabecera(hechizo, [hechizo.c])];
    if (hechizo.ef) piezas.push(texto("EFECTO", hechizo.ef));
    piezas.push(bloque("COSTE", coste, doble ? "La cifra entre paréntesis es el coste mientras se mantiene." : ""));
    if (requisitos.length) piezas.push(bloque("ATRIBUTOS NECESARIOS", requisitos));
    return [...piezas, ...descripcion(hechizo)];
}

function fichaTalisman(talisman) {
    const piezas = [cabecera(talisman, talisman.peso === undefined ? [] : [`Peso ${talisman.peso}`])];
    if (talisman.ef) piezas.push(texto("EFECTO", talisman.ef));
    return [...piezas, ...descripcion(talisman)];
}

const PINTAR = { armas: fichaArma, armaduras: fichaArmadura, hechizos: fichaHechizo, talismanes: fichaTalisman };

/* ---------- Navegación ----------
   La dirección es #seccion o #seccion/objeto, así funciona el gesto "atrás" del móvil. */

let volviendo = false;
let enFicha = false;

/* Guarda por dónde iba la lista antes de salir de ella */
function guardarPosicion() {
    if (!enFicha) SECCIONES[actual].posicion = window.scrollY;
}

function abrir(seccion, ficha) {
    guardarPosicion();
    $("buscador").blur();
    history.pushState({ desdeLista: true }, "", `#${seccion}/${ficha.id}`);
    mostrar();
}

function volverALista() {
    if (history.state?.desdeLista) {
        if (!volviendo) history.back();
        volviendo = true;
    } else {
        history.replaceState(null, "", `#${actual}`);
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
    actual = Object.hasOwn(SECCIONES, seccion) ? seccion : "armas";
    const s = SECCIONES[actual];
    const ficha = id ? s.fichas.find(a => a.id === id) : undefined;
    enFicha = Boolean(ficha);

    for (const boton of $("pestanas").children) {
        boton.classList.toggle("activa", boton.dataset.seccion === actual);
    }
    $("buscador").placeholder = s.buscar;
    $("buscador").value = s.consulta;
    $("listado").hidden = enFicha;
    $("ficha").hidden = !enFicha;
    $("atras").hidden = !enFicha;
    $("fondo").style.backgroundImage = ficha?.img ? `url("${ficha.img}")` : "";

    if (ficha) {
        $("ficha").replaceChildren(...PINTAR[actual](ficha));
        window.scrollTo(0, 0);
        return;
    }

    pintarCategorias();
    pintarLista();
    window.scrollTo(0, s.posicion);
}

/* ---------- Arranque ---------- */

async function cargar(id) {
    const respuesta = await fetch(`${id}.json`);
    if (!respuesta.ok) throw new Error(`${id}: ${respuesta.status}`);
    const datos = await respuesta.json();
    if (datos.curvas) curvas = datos.curvas;

    /* Se puede buscar en español o en inglés */
    const fichas = (datos.armas ?? datos.fichas)
        .map(a => ({ ...a, claves: [clave(a.n), clave(a.en || a.n)] }))
        .sort((a, b) => a.n.localeCompare(b.n, "es"));
    Object.assign(SECCIONES[id], { fichas, consulta: "", categoria: "Todas", posicion: 0 });
}

async function iniciar() {
    try {
        await Promise.all(Object.keys(SECCIONES).map(cargar));
    } catch (error) {
        console.error(error);
        $("estado").textContent = "No se han podido cargar los datos. Revisa la conexión y vuelve a abrir la app.";
        return;
    }

    $("estado").hidden = true;
    history.scrollRestoration = "manual";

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
