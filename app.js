"use strict";

/* Claymore · armas de Elden Ring.
   datos.json junta los datos del juego y los de la Elden Ring Fan API (ver herramientas/). */

const IMAGENES = "https://eldenring.fanapis.com/images/weapons/";
const DANOS = { 0: "Físico", 1: "Magia", 2: "Fuego", 3: "Rayo", 4: "Sagrado" };
const ESTADOS = { 5: "Veneno", 6: "Podredumbre", 7: "Sangrado", 8: "Congelación", 9: "Sueño", 10: "Locura", 11: "Muerte" };
const ATRIBUTOS = { str: "Fuerza", dex: "Destreza", int: "Intelig.", fai: "Fe", arc: "Arcano" };

const $ = id => document.getElementById(id);
let armas = [];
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
    img.onerror = () => img.replaceWith(crear("div", "sin-imagen", "⚔\uFE0E"));
    img.src = IMAGENES + arma.img;
    return img;
}

/* ---------- Lista ---------- */

function filtrar() {
    const consulta = clave($("buscador").value);
    const lista = armas.filter(a =>
        (categoriaActiva === "Todas" || a.c === categoriaActiva) && a.clave.includes(consulta));

    /* Primero las que empiezan por lo escrito */
    return lista.sort((a, b) =>
        b.clave.startsWith(consulta) - a.clave.startsWith(consulta) || a.n.localeCompare(b.n));
}

function pintarLista() {
    const lista = filtrar();
    $("contador").textContent = lista.length === 1 ? "1 arma" : `${lista.length} armas`;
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

function bloquesMejora(datos) {
    const bloques = [];
    const catalizador = "El poder de hechizo no está incluido todavía.";
    const esCatalizador = datos.categoria === "Báculo" || datos.categoria === "Sello sagrado";

    bloques.push(bloque("DAÑO BASE", nombrar(datos.d, DANOS), esCatalizador ? catalizador : ""));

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
    if (arma.crit) textos.push(`Crítico ${arma.crit}`);
    etiquetas.append(...textos.map(t => crear("span", "etiqueta", t)));
    hero.append(imagen(arma), crear("h1", "", arma.n), etiquetas);

    const mejora = crear("div", "mejora");
    const variable = crear("div");
    const botones = [["Sin mejorar", "base"], [`Mejorada +${arma.max}`, "tope"]].map(([texto, nivel]) => {
        const boton = crear("button", "", texto);
        boton.type = "button";
        boton.onclick = () => {
            botones.forEach(b => b.classList.toggle("activa", b === boton));
            variable.replaceChildren(...bloquesMejora({ ...arma[nivel], categoria: arma.c }));
        };
        return boton;
    });
    mejora.append(...botones);
    botones[0].click();

    const piezas = [hero, mejora, variable,
        bloque("REQUISITOS", nombrar(arma.r, ATRIBUTOS))];

    if (arma.txt) {
        const seccion = crear("section", "bloque tarjeta");
        seccion.append(crear("h2", "", "DESCRIPCIÓN"), crear("p", "descripcion", arma.txt));
        piezas.push(seccion);
    }

    $("ficha").replaceChildren(...piezas);
    $("fondo").style.backgroundImage = arma.img ? `url("${IMAGENES + arma.img}")` : "";
}

/* ---------- Navegación: la dirección guarda el arma, así funciona el gesto "atrás" del móvil ---------- */

function abrir(arma) {
    posicionLista = window.scrollY;
    $("buscador").blur();
    location.hash = arma.clave;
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
    const arma = armas.find(a => a.clave === location.hash.slice(1));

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
        armas = (await respuesta.json()).armas.map(a => ({ ...a, clave: clave(a.n) }));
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
