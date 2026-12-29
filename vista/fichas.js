"use strict";

/* Vista: la ficha de cada objeto. */

/* ---------- Armas: poder de hechizo (báculos y sellos) ---------- */

function bloqueHechizo(arma, hechizo) {
    const lista = filas([["Poder de hechizo", ""]]);
    const resultado = lista.querySelector("dd");
    lista.firstChild.classList.add("total");
    const actualizar = () => { resultado.textContent = poderHechizo(arma, hechizo); };

    for (const a of Object.keys(hechizo.esc)) {
        atributos[a] ??= Math.max(arma.r[a] || 0, 40);
        const fila = crear("div", "fila");
        const campo = crear("input");
        Object.assign(campo, { type: "number", inputMode: "numeric", min: 1, max: 99, value: atributos[a], id: `tu-${a}` });
        campo.oninput = () => {
            const valor = Math.trunc(Number(campo.value));
            if (valor < 1 || valor > 99) return;
            atributos[a] = valor;
            guardarAtributos();
            actualizar();
        };
        /* Si se deja vacío o fuera de rango, vuelve el último valor válido */
        campo.onblur = () => { campo.value = atributos[a]; };
        const etiqueta = crear("label", "", `Tu ${ATRIBUTOS[a]}`);
        etiqueta.htmlFor = campo.id;
        fila.append(etiqueta, campo);
        lista.append(fila);
    }

    actualizar();
    return apartado("Con tus atributos", lista);
}

/* ---------- Fichas ---------- */

/* Lo primero que hay que saber: qué pide el arma y con qué escala */
function requisitosArma(arma, datos) {
    const seccion = apartado("Requisitos y escalado", tabla(ATRIBUTOS, Object.keys(ATRIBUTOS), [
        { titulo: "Necesario", clase: "", valores: arma.r },
        { titulo: "Escalado", clase: "escala", valores: datos.s }
    ]));
    if (!nombrar(arma.r, ATRIBUTOS).length) seccion.append(crear("p", "nota", "No necesita ningún atributo."));
    if (!nombrar(datos.s, ATRIBUTOS).length) seccion.append(crear("p", "nota", "No escala con ningún atributo."));
    return seccion;
}

/* Ataque y bloqueo en una sola tabla, como en el menú del juego */
function combate(arma, datos, escudo) {
    const columnas = [{ titulo: "Ataque", clase: "", valores: datos.d }];
    if (arma.bloqueo) columnas.push({ titulo: "Bloqueo", clase: "", valores: arma.bloqueo });
    /* En los escudos importa más lo que paran */
    if (escudo) columnas.reverse();
    const tipos = Object.keys(DANOS).filter(k => columnas.some(c => c.valores[k]));

    const resto = [];
    if (arma.aguante !== undefined) resto.push(["Estabilidad", arma.aguante]);
    if (arma.crit && !escudo) resto.push(["Crítico", arma.crit]);
    if (arma.peso !== undefined) resto.push(["Peso", arma.peso]);

    const seccion = apartado(escudo ? "Defensa y ataque" : "Ataque y defensa", tabla(DANOS, tipos, columnas), filas(resto));
    if (arma.bloqueo && datos === arma.tope) seccion.append(crear("p", "nota", "El bloqueo es el del arma sin mejorar."));
    return seccion;
}

function fichaArma(arma) {
    const escudo = arma.c.toLowerCase().includes("escudo");
    const mejora = crear("div", "mejora");
    const variable = crear("div");
    const niveles = [["Sin mejorar", "base"], ...(arma.max ? [[`Mejorada +${arma.max}`, "tope"]] : [])];
    const botones = niveles.map(([nombre, nivel]) => {
        const boton = crearBoton("", nombre, () => {
            botones.forEach(b => b.classList.toggle("activa", b === boton));
            const datos = arma[nivel];
            const bloques = [requisitosArma(arma, datos)];
            if (datos.h) bloques.push(bloqueHechizo(arma, datos.h));
            bloques.push(combate(arma, datos, escudo));
            const estados = nombrar(datos.e, ESTADOS);
            if (estados.length) bloques.push(apartado("Efectos pasivos", filas(estados)));
            variable.replaceChildren(...bloques);
        });
        return boton;
    });
    mejora.append(...botones);
    botones[0].click();
    const selector = arma.max ? mejora : crear("p", "nota sin-mejora", "Esta arma no se puede mejorar.");

    return [cabecera(arma, arma.c), selector, variable, ...dondeConseguirlo(arma), ...descripcion(arma)];
}

function fichaArmadura(pieza) {
    const resistencias = nombrar(pieza.res, RESISTENCIAS, true);
    if (pieza.eq !== undefined) resistencias.push(["Aplomo", pieza.eq]);
    if (pieza.peso !== undefined) resistencias.push(["Peso", pieza.peso]);

    const piezas = [cabecera(pieza, pieza.c),
        apartado("Negación de daños", filas(nombrar(pieza.neg, NEGACION, true), "dos columnas")),
        apartado("Resistencia", filas(resistencias, "dos"))];
    if (pieza.ef) piezas.push(texto("Efecto", pieza.ef));
    return [...piezas, ...dondeConseguirlo(pieza), ...descripcion(pieza)];
}

function fichaHechizo(hechizo) {
    const coste = nombrar(hechizo, { pc: "PC", ag: "Resistencia", ran: "Ranuras" }, true);
    /* Algunos cuestan una cantidad al lanzar y otra al mantener: "36 (4)" */
    const doble = coste.some(([, v]) => typeof v === "string");

    const piezas = [cabecera(hechizo, hechizo.c),
        apartado("Requisitos", tabla(ATRIBUTOS, ["int", "fai", "arc"], [{ titulo: "Necesario", clase: "", valores: hechizo.r }])),
        apartado("Coste", filas(coste))];
    if (doble) piezas.at(-1).append(crear("p", "nota", "La cifra entre paréntesis es el coste mientras se mantiene."));
    if (hechizo.ef) piezas.push(texto("Efecto", hechizo.ef));
    return [...piezas, ...dondeConseguirlo(hechizo), ...descripcion(hechizo)];
}

function fichaTalisman(talisman) {
    const piezas = [cabecera(talisman, "Talismán")];
    if (talisman.ef) piezas.push(texto("Efecto", talisman.ef));
    if (talisman.peso !== undefined) piezas.push(apartado("Equipo", filas([["Peso", talisman.peso]])));
    return [...piezas, ...dondeConseguirlo(talisman), ...descripcion(talisman)];
}

const PINTAR = {
    armas: fichaArma, armaduras: fichaArmadura, hechizos: fichaHechizo, talismanes: fichaTalisman,
    lagrimas: fichaLagrima, afiladores: fichaAfilador, claves: fichaClave
};

/* ---------- Fichas de las lágrimas y de las hojas de afilar ---------- */

const duracion = s => s === null ? "Hasta que mueres" : s === 0 ? "Al instante" : s % 60 ? `${s} segundos` : `${s / 60} minutos`;

function fichaLagrima(lagrima) {
    /* El propio vial sale entre las lágrimas, pero no es una */
    if (lagrima.herramienta) return fichaObjeto(lagrima, "Herramienta");

    const efecto = texto("Efecto", lagrima.cifra, `Dura: ${duracion(lagrima.dur).toLowerCase()}.`);
    if (lagrima.dlc) efecto.querySelector("p").lang = "en";
    if (lagrima.copias) efecto.append(crear("p", "nota", "En el juego hay dos: puedes mezclar las dos a la vez."));

    return [cabecera(lagrima, "Lágrima de cristal"), efecto, ...dondeConseguirlo(lagrima), ...descripcion(lagrima)];
}

function fichaAfilador(objeto) {
    return fichaObjeto(objeto, "Para cambiar la afinidad de las armas");
}

/* Los objetos clave: medallones, llaves, esferas, objetos de misión... */
function fichaClave(objeto) {
    const piezas = fichaObjeto(objeto, TIPO_DE_CLAVE[objeto.c], "Para qué sirve");
    /* Del DLC no hay textos oficiales en el proyecto: van en inglés */
    if (objeto.dlc) for (const p of piezas) p.querySelector?.(".descripcion")?.setAttribute("lang", "en");
    return piezas;
}

const TIPO_DE_CLAVE = {
    Medallones: "Parte de medallón", Llaves: "Llave", Misiones: "Objeto de misión", Vendedores: "Esfera de vendedor",
    Forja: "Esfera de piedras de forja", Mejoras: "Mejora del personaje", Herramientas: "Herramienta", Runas: "Runa",
    Mapas: "Fragmento de mapa", Libros: "Libro", Recetas: "Libro de recetas"
};

function fichaObjeto(objeto, tipo, titulo = "Efecto") {
    const piezas = [cabecera(objeto, tipo)];
    if (objeto.ef) piezas.push(texto(titulo, objeto.ef));
    return [...piezas, ...dondeConseguirlo(objeto), ...descripcion(objeto)];
}
