"use strict";

/* Archivos de la app: red primero y, si no hay red, caché. Imágenes y trozos de mapa ya vistos: caché primero. */

const ESTATICO = "claymore-estatico-v23";
const IMAGENES = "claymore-imagenes-v2";
const MAPA = "claymore-mapa-v1"; // si se regeneran los trozos, subir el número
const VISTAS_MAPA = ["recursos/mapa/superficie.webp", "recursos/mapa/subsuelo.webp"];
const MAX_IMAGENES = 120; // pocas: el navegador reserva mucho espacio por cada imagen de otra web
const ESPERA_RED_MS = 3000; // con mala cobertura se usa la copia guardada en vez de esperar
const ARCHIVOS = ["./", "index.html", "manifest.json", "vista/style.css?v=21",
    "modelo/config.js?v=21", "modelo/carga.js?v=21", "modelo/busqueda.js?v=21", "modelo/calculos.js?v=21",
    "vista/elementos.js?v=21", "vista/piezas.js?v=21", "vista/lista.js?v=21",
    "vista/mapa.js?v=21", "vista/fichas.js?v=21", "vista/builds.js?v=21",
    "controlador/navegacion.js?v=21", "controlador/inicio.js?v=21",
    "modelo/datos/armas.json", "modelo/datos/armaduras.json", "modelo/datos/hechizos.json",
    "modelo/datos/talismanes.json", "modelo/datos/lugares.json", "modelo/datos/builds.json", "modelo/datos/lagrimas.json",
    "modelo/datos/claves.json", "modelo/datos/copias.json",
    "recursos/fuentes/eb-garamond-latin-400-normal.woff2", "recursos/fuentes/eb-garamond-latin-400-italic.woff2",
    "recursos/fuentes/eb-garamond-latin-600-normal.woff2",
    "recursos/fuentes/literata-latin-400-normal.woff2", "recursos/fuentes/literata-latin-600-normal.woff2",
    "recursos/iconos/barra-objetos.png", "recursos/iconos/barra-builds.png", "recursos/iconos/barra-claves.png",
    "recursos/iconos/logo.png",
    "recursos/iconos/icon-180.png", "recursos/iconos/icon-192.png", "recursos/iconos/icon-512.png"];

self.addEventListener("install", event => {
    event.waitUntil(caches.open(ESTATICO)
        /* "reload" salta la caché del navegador: GitHub Pages deja guardar los archivos 10 minutos */
        .then(cache => cache.addAll(ARCHIVOS.map(archivo => new Request(archivo, { cache: "reload" }))))
        .then(() => caches.open(MAPA))
        .then(cache => cache.addAll(VISTAS_MAPA))
        .then(() => self.skipWaiting()));
});

/* El mapa cambió de carpeta: los trozos ya vistos se conservan con su dirección nueva */
async function mudarMapa() {
    const cache = await caches.open(MAPA);
    for (const peticion of await cache.keys()) {
        if (!peticion.url.includes("/mapa/") || peticion.url.includes("/recursos/mapa/")) continue;
        await cache.put(peticion.url.replace("/mapa/", "/recursos/mapa/"), await cache.match(peticion));
        await cache.delete(peticion);
    }
}

self.addEventListener("activate", event => {
    event.waitUntil(caches.keys()
        .then(claves => Promise.all(claves
            .filter(c => c.startsWith("claymore-") && c !== ESTATICO && c !== IMAGENES && c !== MAPA)
            .map(c => caches.delete(c))))
        .then(() => mudarMapa().catch(() => {}))
        .then(() => self.clients.claim()));
});

async function redPrimero(peticion) {
    const cache = await caches.open(ESTATICO);

    const red = fetch(peticion, { cache: "no-cache" }).then(async respuesta => {
        if (respuesta.ok) await cache.put(peticion, respuesta.clone()).catch(() => {});
        return respuesta;
    });
    const espera = new Promise((_, rechazar) => setTimeout(rechazar, ESPERA_RED_MS));

    /* Los archivos llevan ?v=: primero esa versión exacta, para no mezclar el código de dos versiones */
    const exacta = () => cache.match(peticion);
    const cualquiera = () => cache.match(peticion, { ignoreSearch: true });
    try {
        const respuesta = await Promise.race([red, espera]);
        /* Si la web responde con un error, mejor la copia guardada */
        return respuesta.ok ? respuesta : await exacta() || await cualquiera() || respuesta;
    } catch {
        /* Sin esa versión guardada, merece la pena seguir esperando a la red; si no llega, la que haya */
        return await exacta() || red.catch(async error => await cualquiera() || Promise.reject(error));
    }
}

async function cachePrimero(peticion) {
    const cache = await caches.open(IMAGENES);
    const guardada = await cache.match(peticion);
    if (guardada) return guardada;

    const respuesta = await fetch(peticion);
    /* La wiki no permite CORS: la respuesta llega "opaca" y no se puede leer su estado */
    if (respuesta.ok || respuesta.type === "opaque") {
        await cache.put(peticion, respuesta.clone()).catch(() => {});
        const claves = await cache.keys();
        await Promise.all(claves.slice(0, Math.max(0, claves.length - MAX_IMAGENES)).map(c => cache.delete(c)));
    }
    return respuesta;
}

/* Los trozos de mapa son nuestros y no cambian: se guardan según se van viendo */
async function mapaGuardado(peticion) {
    const cache = await caches.open(MAPA);
    const guardado = await cache.match(peticion);
    if (guardado) return guardado;

    const respuesta = await fetch(peticion);
    if (respuesta.ok) await cache.put(peticion, respuesta.clone()).catch(() => {});
    return respuesta;
}

self.addEventListener("fetch", event => {
    const peticion = event.request;
    if (peticion.method !== "GET") return;

    const url = new URL(peticion.url);

    if (url.origin === self.location.origin) {
        event.respondWith(url.pathname.includes("/mapa/") ? mapaGuardado(peticion) : redPrimero(peticion));
    } else if (url.hostname === "eldenring.wiki.gg") {
        event.respondWith(cachePrimero(peticion));
    }
});
