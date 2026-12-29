"use strict";

/* Modelo: lo que se calcula a partir de los datos. */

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

/* Los atributos que escribe la persona se recuerdan en el móvil */
let atributos = {};
try {
    atributos = JSON.parse(localStorage.getItem("claymore-atributos")) || {};
} catch {
    atributos = {};
}

function guardarAtributos() {
    try { localStorage.setItem("claymore-atributos", JSON.stringify(atributos)); } catch {}
}

/* 100 + escalado de cada atributo; si falta algún requisito, el juego lo deja en 60 */
function poderHechizo(arma, { curva, esc }) {
    const usados = Object.keys(esc);
    if (usados.some(a => atributos[a] < (arma.r[a] || 0))) return 60;
    return Math.floor(100 * usados.reduce((total, a) => total + curvas[curva][atributos[a]] * esc[a], 1));
}

/* Las que ya traen el daño o el estado, y las que la wiki señala aparte */
function armasDe(build) {
    const [tabla, k] = build.estado ? ["e", build.estado] : ["d", build.dano];
    return SECCIONES.armas.fichas.filter(a => a.base[tabla]?.[k] || a.id in (build.armas ?? {}));
}
