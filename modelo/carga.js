"use strict";

/* Modelo: carga de los .json de modelo/datos/ (juntan datos del juego, de la wiki y los textos
   oficiales; ver herramientas/). */

let curvas = {};
let builds = null;
let lugares = { lugares: {}, objetos: {} };

/* Si falla, la app funciona igual, sin el apartado de dónde se consigue */
async function cargarLugares() {
    try {
        const respuesta = await fetch("modelo/datos/lugares.json");
        if (respuesta.ok) lugares = await respuesta.json();
    } catch (error) {
        console.error(error);
    }
}

/* Si fallan, quedan los objetos */
async function cargarBuilds() {
    try {
        const respuesta = await fetch("modelo/datos/builds.json");
        if (!respuesta.ok) throw new Error(`builds.json: ${respuesta.status}`);
        const datos = await respuesta.json();
        APARTE.afiladores.fichas = datos.afiladores.map(f => ({ ...f, seccion: "afiladores" }));
        builds = { ...datos, afinables: new Set(datos.afinables) };
    } catch (error) {
        console.error(error);
    }
}

async function cargar(id) {
    const respuesta = await fetch(`modelo/datos/${id}.json`);
    if (!respuesta.ok) throw new Error(`${id}: ${respuesta.status}`);
    const datos = await respuesta.json();
    if (datos.curvas) curvas = datos.curvas;

    /* Se puede buscar en español o en inglés */
    const todas = datos.armas ?? datos.fichas;
    /* El vial de médika milagrosa va como una casilla más entre sus lágrimas */
    if (datos.vial) todas.push({ ...datos.vial, c: "Otras", herramienta: true });

    const fichas = todas
        .map(a => ({ ...a, seccion: id, claves: [clave(a.n), clave(a.en || a.n)] }))
        /* numeric: la Esfera [10] va después de la [9] */
        .sort((a, b) => a.n.localeCompare(b.n, "es", { numeric: true }));
    const mezcla = SECCIONES[id].parte ? null : barajar(fichas);
    Object.assign(SECCIONES[id], { fichas, mezcla, consulta: "", categoria: "Todas", posicion: 0 });
}
