"use strict";

/* Archivos de la app: red primero y, si no hay red, caché. Imágenes ya vistas: caché primero. */

const ESTATICO = "claymore-estatico-v4";
const IMAGENES = "claymore-imagenes-v2";
const MAX_IMAGENES = 120; // pocas: el navegador reserva mucho espacio por cada imagen de otra web
const ESPERA_RED_MS = 3000; // con mala cobertura se usa la copia guardada en vez de esperar
const ARCHIVOS = ["./", "index.html", "style.css?v=4", "app.js?v=4", "manifest.json",
    "armas.json", "armaduras.json", "hechizos.json", "talismanes.json",
    "fuentes/eb-garamond-latin-400-normal.woff2", "fuentes/eb-garamond-latin-400-italic.woff2",
    "fuentes/eb-garamond-latin-600-normal.woff2", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", event => {
    event.waitUntil(caches.open(ESTATICO)
        /* "reload" salta la caché del navegador: GitHub Pages deja guardar los archivos 10 minutos */
        .then(cache => cache.addAll(ARCHIVOS.map(archivo => new Request(archivo, { cache: "reload" }))))
        .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
    event.waitUntil(caches.keys()
        .then(claves => Promise.all(claves
            .filter(c => c.startsWith("claymore-") && c !== ESTATICO && c !== IMAGENES)
            .map(c => caches.delete(c))))
        .then(() => self.clients.claim()));
});

async function redPrimero(peticion) {
    const cache = await caches.open(ESTATICO);

    const red = fetch(peticion, { cache: "no-cache" }).then(async respuesta => {
        if (respuesta.ok) await cache.put(peticion, respuesta.clone()).catch(() => {});
        return respuesta;
    });
    const espera = new Promise((_, rechazar) => setTimeout(rechazar, ESPERA_RED_MS));

    try {
        return await Promise.race([red, espera]);
    } catch {
        /* Sin copia guardada, merece la pena seguir esperando a la red */
        return await cache.match(peticion, { ignoreSearch: true }) || red;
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

self.addEventListener("fetch", event => {
    const peticion = event.request;
    if (peticion.method !== "GET") return;

    const url = new URL(peticion.url);

    if (url.origin === self.location.origin) {
        event.respondWith(redPrimero(peticion));
    } else if (url.hostname === "eldenring.wiki.gg") {
        event.respondWith(cachePrimero(peticion));
    }
});
