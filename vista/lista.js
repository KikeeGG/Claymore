"use strict";

/* Vista: la lista de cada pestaña y sus filtros. */

/* ---------- Lista ---------- */

/* Cada tarjeta se crea una sola vez: así escribir en el buscador no recarga las imágenes */
function tarjeta(seccion, ficha) {
    if (!ficha.tarjeta) {
        ficha.tarjeta = crearBoton("objeto", undefined, () => abrir(seccion, ficha));
        ficha.tarjeta.append(imagen(ficha, true), crear("span", "", ficha.n));
    }
    return ficha.tarjeta;
}

function pintarLista() {
    const s = SECCIONES[actual];
    const consulta = clave(s.consulta);
    const lista = coincidencias(actual, consulta, s.categoria);

    $("contador").textContent = lista.length === 1 ? "1 resultado" : `${lista.length} resultados`;
    $("rejilla").replaceChildren(...lista.map(ficha => tarjeta(actual, ficha)));

    /* Lo mismo en las otras pestañas, por si se busca en la que no es */
    const otras = !consulta ? [] : Object.keys(SECCIONES)
        .filter(id => id !== actual)
        .map(id => [id, coincidencias(id, consulta).length])
        .filter(([, total]) => total);

    $("otras").replaceChildren(...otras.map(([id, total]) =>
        crearBoton("categoria", `${total} en ${SECCIONES[id].nombre} →`, () => buscarEn(id))));
}

function pintarCategorias() {
    const s = SECCIONES[actual];
    const nombres = s.categorias ?? [...new Set(s.fichas.map(a => a.c))].sort((a, b) => a.localeCompare(b, "es"));

    $("categorias").replaceChildren(...(nombres.length ? ["Todas", ...nombres] : []).map(nombre => {
        const boton = crearBoton("categoria", nombre, () => elegirCategoria(nombre, boton));
        boton.classList.toggle("activa", nombre === s.categoria);
        return boton;
    }));

    /* La fila se desliza de lado: que el filtro elegido no quede fuera de la vista */
    const fila = $("categorias"), activa = fila.querySelector(".activa");
    if (activa) fila.scrollLeft += activa.getBoundingClientRect().left - fila.getBoundingClientRect().left
        - (fila.clientWidth - activa.offsetWidth) / 2;
}
