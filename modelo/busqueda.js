"use strict";

/* Modelo: el buscador. */

/* "Rivers of Blood" y "rivers-of blood" deben ser lo mismo */
function clave(texto) {
    return texto.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/* Fisher-Yates sobre una copia: la lista original se queda en orden alfabético */
function barajar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

function coincidencias(seccion, consulta, categoria = "Todas") {
    /* En "Todas", sin buscar nada, las pestañas de Objetos salen mezcladas; con filtro o búsqueda, en orden */
    const { fichas, mezcla } = SECCIONES[seccion];
    const lista = (!consulta && categoria === "Todas" && mezcla || fichas).filter(a =>
        (categoria === "Todas" || a.c === categoria) && a.claves.some(k => k.includes(consulta)));

    /* Primero las que empiezan por lo escrito */
    const empieza = a => a.claves.some(k => k.startsWith(consulta));
    return consulta ? lista.sort((a, b) => empieza(b) - empieza(a)) : lista;
}
