"use strict";

/* Claymore · armas de Elden Ring.
   datos.json junta datos del juego, de la wiki y los textos oficiales (ver herramientas/). */

const DANOS = { 0: "Físico", 1: "Magia", 2: "Fuego", 3: "Rayo", 4: "Sagrado" };
const ESTADOS = { 5: "Veneno", 6: "Podredumbre", 7: "Sangrado", 8: "Congelación", 9: "Sueño", 10: "Locura", 11: "Muerte" };
const ATRIBUTOS = { str: "Fuerza", dex: "Destreza", int: "Intelig.", fai: "Fe", arc: "Arcano" };

const $ = id => document.getElementById(id);
let armas = [];
let curvas = {};
let categoriaActiva = "Todas";
let posicionLista = 0;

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

function imagen(arma, perezosa) {
    if (!arma.img) return crear("div", "sin-imagen", "⚔\uFE0E");

    const img = crear("img");
    img.alt = arma.n;
    if (perezosa) img.loading = "lazy";
    img.onerror = () => {
        img.replaceWith(crear("div", "sin-imagen", "⚔\uFE0E"));
        /* La caché no puede distinguir un fallo de una imagen buena: se borra para volver a pedirla */
        window.caches?.open("claymore-imagenes-v2").then(cache => cache.delete(arma.img)).catch(() => {});
    };
    img.src = arma.img;
    return img;
}

/* ---------- Lista ---------- */

function filtrar() {
    const consulta = clave($("buscador").value);
    const lista = armas.filter(a =>
        (categoriaActiva === "Todas" || a.c === categoriaActiva) && a.claves.some(k => k.includes(consulta)));

    /* Primero las que empiezan por lo escrito */
    return lista.sort((a, b) =>
        b.claves.some(k => k.startsWith(consulta)) - a.claves.some(k => k.startsWith(consulta))
        || a.n.localeCompare(b.n, "es"));
}

function pintarLista() {
    const lista = filtrar();
    $("contador").textContent = lista.length === 1 ? "1 resultado" : `${lista.length} resultados`;
    $("rejilla").replaceChildren(...lista.map(arma => {
        const boton = crear("button", "arma tarjeta");
        boton.type = "button";
        boton.append(imagen(arma, true), crear("span", "", arma.n));
        boton.onclick = () => abrir(arma);
        return boton;
    }));
}

function pintarCategorias() {
    const nombres = ["Todas", ...[...new Set(armas.map(a => a.c))].sort((a, b) => a.localeCompare(b))];
    $("categorias").replaceChildren(...nombres.map(nombre => {
        const boton = crear("button", "categoria", nombre);
        boton.type = "button";
        boton.classList.toggle("activa", nombre === categoriaActiva);
        boton.onclick = () => {
            categoriaActiva = nombre;
            for (const otro of $("categorias").children) otro.classList.toggle("activa", otro === boton);
            mostrarLista();
            pintarLista();
        };
        return boton;
    }));
}

/* ---------- Ficha ---------- */

function bloque(titulo, pares, nota) {
    const seccion = crear("section", "bloque tarjeta");
    const rejilla = crear("div", "valores");

    for (const [nombre, valor] of pares) {
        const celda = crear("div", "valor");
        celda.append(crear("strong", "", valor), crear("small", "", nombre));
        rejilla.append(celda);
    }

    seccion.append(crear("h2", "", titulo), rejilla);
    if (nota) seccion.append(crear("p", "nota", nota));
    return seccion;
}

function nombrar(valores, nombres) {
    return Object.entries(valores).filter(([, v]) => v).map(([k, v]) => [nombres[k], v]);
}

/* ---------- Poder de hechizo (báculos y sellos) ---------- */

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
        etiqueta.append(campo, crear("small", "", `Tu ${ATRIBUTOS[a]}`));
        campos.append(etiqueta);
    }

    actualizar();
    seccion.append(crear("h2", "", "PODER DE HECHIZO"), resultado, campos);
    return seccion;
}

/* ---------- Bloques según la mejora ---------- */

function bloquesMejora(arma, datos) {
    const bloques = [];
    if (datos.h) bloques.push(bloqueHechizo(arma, datos.h));
    bloques.push(bloque("DAÑO BASE", nombrar(datos.d, DANOS)));

    const estados = nombrar(datos.e, ESTADOS);
    if (estados.length) bloques.push(bloque("EFECTOS", estados));

    bloques.push(bloque("ESCALADO", nombrar(datos.s, ATRIBUTOS)));
    return bloques;
}

function pintarFicha(arma) {
    const hero = crear("section", "hero tarjeta");
    const etiquetas = crear("div", "etiquetas");
    const textos = [arma.c];
    if (arma.dlc) textos.push("DLC");
    if (arma.peso !== undefined) textos.push(`Peso ${arma.peso}`);
    if (arma.crit && !arma.c.startsWith("Escudo") && arma.c !== "Gran escudo") textos.push(`Crítico ${arma.crit}`);
    etiquetas.append(...textos.map(t => crear("span", "etiqueta", t)));
    hero.append(imagen(arma), crear("h1", "", arma.n));
    if (arma.en && arma.en !== arma.n) hero.append(crear("p", "original", arma.en));
    hero.append(etiquetas);

    const mejora = crear("div", "mejora");
    const variable = crear("div");
    const botones = [["Sin mejorar", "base"], [`Mejorada +${arma.max}`, "tope"]].map(([texto, nivel]) => {
        const boton = crear("button", "", texto);
        boton.type = "button";
        boton.onclick = () => {
            botones.forEach(b => b.classList.toggle("activa", b === boton));
            variable.replaceChildren(...bloquesMejora(arma, arma[nivel]));
        };
        return boton;
    });
    mejora.append(...botones);
    botones[0].click();

    const piezas = [hero, mejora, variable,
        bloque("REQUISITOS", nombrar(arma.r, ATRIBUTOS))];

    if (arma.bloqueo) {
        const pares = Object.entries(arma.bloqueo).map(([k, v]) => [DANOS[k], v]);
        if (arma.aguante !== undefined) pares.push(["Aguante", arma.aguante]);
        const proteccion = bloque("AL BLOQUEAR (SIN MEJORAR)", pares);
        /* En los escudos es lo primero que se quiere ver */
        piezas.splice(arma.c.includes("scudo") ? 1 : 3, 0, proteccion);
    }

    if (arma.txt) {
        const seccion = crear("section", "bloque tarjeta");
        seccion.append(crear("h2", "", "DESCRIPCIÓN"), crear("p", "descripcion", arma.txt));
        if (!arma.es) seccion.append(crear("p", "nota", "Sin texto oficial en español: se muestra en inglés."));
        piezas.push(seccion);
    }

    $("ficha").replaceChildren(...piezas);
    $("fondo").style.backgroundImage = arma.img ? `url("${arma.img}")` : "";
}

/* ---------- Navegación: la dirección guarda el arma, así funciona el gesto "atrás" del móvil ---------- */

function abrir(arma) {
    posicionLista = window.scrollY;
    $("buscador").blur();
    location.hash = arma.id;
}

function mostrarLista() {
    if (location.hash) {
        history.replaceState(null, "", location.pathname + location.search);
    }
    $("ficha").hidden = true;
    $("atras").hidden = true;
    $("listado").hidden = false;
    $("fondo").style.backgroundImage = "";
}

function navegar() {
    const arma = armas.find(a => a.id === location.hash.slice(1));

    if (!arma) {
        mostrarLista();
        window.scrollTo(0, posicionLista);
        return;
    }

    pintarFicha(arma);
    $("listado").hidden = true;
    $("ficha").hidden = false;
    $("atras").hidden = false;
    window.scrollTo(0, 0);
}

/* ---------- Arranque ---------- */

async function iniciar() {
    try {
        const respuesta = await fetch("datos.json");
        if (!respuesta.ok) throw new Error(respuesta.status);
        const datos = await respuesta.json();
        curvas = datos.curvas;
        /* Se puede buscar en español o en inglés */
        armas = datos.armas.map(a => ({ ...a, claves: [clave(a.n), clave(a.en || a.n)] }));
    } catch (error) {
        console.error(error);
        $("estado").textContent = "No se han podido cargar las armas. Revisa la conexión y vuelve a abrir la app.";
        return;
    }

    $("estado").hidden = true;
    pintarCategorias();
    pintarLista();

    $("buscador").addEventListener("input", () => {
        mostrarLista();
        pintarLista();
    });

    $("formulario").addEventListener("submit", event => {
        event.preventDefault();
        const lista = filtrar();
        if ($("buscador").value.trim() && lista.length) abrir(lista[0]);
        else $("buscador").blur();
    });

    $("atras").addEventListener("click", () => {
        mostrarLista();
        window.scrollTo(0, posicionLista);
    });

    window.addEventListener("hashchange", navegar);
    navegar();

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./service-worker.js").catch(console.error);
    }
}

iniciar();
