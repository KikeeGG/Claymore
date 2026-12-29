"use strict";

/* Vista: los trozos con los que se montan las fichas y las builds. */

/* ---------- Piezas de una ficha ---------- */

function apartado(titulo, ...contenido) {
    const seccion = crear("section", "bloque");
    seccion.append(crear("h2", "", titulo), ...contenido);
    return seccion;
}

/* Lista de filas "nombre ........ valor" */
function filas(pares, clase = "") {
    const lista = crear("dl", `filas ${clase}`);
    for (const [nombre, valor] of pares) {
        const fila = crear("div", "fila");
        fila.append(crear("dt", "", nombre), crear("dd", "", valor));
        lista.append(fila);
    }
    return lista;
}

/* columnas: [{ titulo, clase, valores }]. Las filas sin ningún valor se ven atenuadas */
function tabla(nombres, claves, columnas) {
    const elemento = crear("table", "tabla");
    const titulos = crear("tr");
    titulos.append(crear("td"), ...columnas.map(c => {
        const th = crear("th", "", c.titulo);
        th.scope = "col";
        return th;
    }));
    const cabeza = crear("thead");
    cabeza.append(titulos);

    const cuerpo = crear("tbody");
    for (const k of claves) {
        const fila = crear("tr");
        const nombre = crear("th", "", nombres[k]);
        nombre.scope = "row";
        fila.append(nombre, ...columnas.map(c => crear("td", c.clase, c.valores[k] || "–")));
        fila.classList.toggle("vacia", !columnas.some(c => c.valores[k]));
        cuerpo.append(fila);
    }
    elemento.append(cabeza, cuerpo);
    return elemento;
}

/* Pares [nombre, valor] en el orden de "nombres", solo de los datos que existen y no son cero */
function nombrar(valores, nombres, conCeros = false) {
    return Object.entries(nombres)
        .filter(([k]) => valores[k] !== undefined && (conCeros || valores[k]))
        .map(([k, nombre]) => [nombre, valores[k]]);
}

function texto(titulo, contenido, nota) {
    const seccion = apartado(titulo, crear("p", "descripcion", contenido));
    if (nota) seccion.append(crear("p", "nota", nota));
    return seccion;
}

function cabecera(ficha, tipo) {
    const hero = crear("section", "hero");
    hero.append(imagen(ficha), crear("h1", "", ficha.n));
    if (ficha.en && ficha.en !== ficha.n) hero.append(crear("p", "original", ficha.en));
    const aviso = ficha.dlc ? " (contenido del DLC)" : ficha.te ? " (solo con la Tarnished Edition o su pack)" : "";
    hero.append(crear("div", "filo"), crear("p", "tipo", tipo + aviso));
    return hero;
}

function descripcion(ficha) {
    return ficha.txt
        ? [texto("Descripción", ficha.txt, ficha.es ? "" : "Sin texto oficial en español: se muestra en inglés.")]
        : [];
}

/* ---------- Filas con nota ---------- */

/* Imagen, nombre y una línea que dice qué aporta */
function linea(ficha, nota) {
    const boton = crearBoton("linea", undefined, () => abrir(ficha.seccion, ficha));
    const textos = crear("span");
    const nombre = crear("strong", "", ficha.n);
    if (ficha.dlc) nombre.append(" ", crear("em", "dlc", "DLC"));
    const frase = crear("small", "", nota || ficha.cifra || ficha.ef || "");
    /* Lo del DLC viene en inglés; las notas propias, no */
    if (!nota && ficha.dlc) frase.lang = "en";
    textos.append(nombre, frase);
    boton.append(imagen(ficha, true), textos);
    return boton;
}

/* Tarjetas propias: las de las listas no pueden estar en dos sitios a la vez */
function cuadricula(seccion, lista) {
    const rejilla = crear("div", "rejilla");
    rejilla.append(...lista.map(ficha => {
        const boton = crearBoton("objeto", undefined, () => abrir(seccion, ficha));
        boton.append(imagen(ficha, true), crear("span", "", ficha.n));
        return boton;
    }));
    return rejilla;
}

function titular(titulo, frase) {
    const hero = crear("div", "titular");
    hero.append(crear("h1", "", titulo), crear("div", "filo"), crear("p", "", frase));
    return hero;
}
