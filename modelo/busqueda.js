"use strict";

/* Modelo: el buscador. */

/* "Rivers of Blood" y "rivers-of blood" deben ser lo mismo */
function clave(texto) {
    return texto.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function coincidencias(seccion, consulta, categoria = "Todas") {
    const lista = SECCIONES[seccion].fichas.filter(a =>
        (categoria === "Todas" || a.c === categoria) && a.claves.some(k => k.includes(consulta)));

    /* Primero las que empiezan por lo escrito */
    const empieza = a => a.claves.some(k => k.startsWith(consulta));
    return consulta ? lista.sort((a, b) => empieza(b) - empieza(a)) : lista;
}
