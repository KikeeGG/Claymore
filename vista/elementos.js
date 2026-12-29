"use strict";

/* Vista: cómo se crean los elementos y las imágenes. */

const $ = id => document.getElementById(id);

function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

function crearBoton(clase, texto, alPulsar) {
    const boton = crear("button", clase, texto);
    boton.type = "button";
    boton.onclick = alPulsar;
    return boton;
}

const rotas = new Set(); // [hueco, ficha] de las imágenes que no llegaron

function imagen(ficha, perezosa) {
    const hueco = () => crear("div", "sin-imagen", "◆");
    if (!ficha.img) return hueco();

    const img = crear("img");
    img.alt = ficha.n;
    if (perezosa) img.loading = "lazy";
    img.onerror = () => {
        const sustituto = hueco();
        img.replaceWith(sustituto);
        rotas.add([sustituto, ficha]);
        /* La caché no puede distinguir un fallo de una imagen buena: se borra para volver a pedirla */
        window.caches?.open(CACHE_IMAGENES).then(cache => cache.delete(ficha.img)).catch(() => {});
    };
    img.src = ficha.img;
    return img;
}

/* Al volver la cobertura */
window.addEventListener("online", () => {
    const pendientes = [...rotas];
    rotas.clear();
    for (const [hueco, ficha] of pendientes) hueco.replaceWith(imagen(ficha, true));
});
