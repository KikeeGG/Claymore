"use strict";

/* Archivos de la app: red primero y, si no hay red, caché. Imágenes ya vistas: caché primero. */

const ESTATICO = "claymore-estatico-v2";
const IMAGENES = "claymore-imagenes-v2";
const MAX_IMAGENES = 120; // pocas: el navegador reserva mucho espacio por cada imagen de otra web
const ARCHIVOS = ["./", "index.html", "style.css", "app.js", "datos.json", "manifest.json",
    "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", event => {
    event.waitUntil(caches.open(ESTATICO)
        .then(cache => cache.addAll(ARCHIVOS))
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

    try {
        const respuesta = await fetch(peticion);
        if (respuesta.ok) await cache.put(peticion, respuesta.clone()).catch(() => {});
        return respuesta;
    } catch {
        return await cache.match(peticion, { ignoreSearch: true }) || Response.error();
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
