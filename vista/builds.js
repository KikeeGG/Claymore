"use strict";

/* Vista: la pantalla de builds. */

/* ---------- Builds ---------- */

/* La build ya montada: qué llevar puesto, con qué atributos y cómo jugarla */
function pintarMontada(montada) {
    const ficha = (seccion, id) => SECCIONES[seccion].fichas.find(f => f.id === id);
    const grupo = (titulo, seccion, pares) => pares.length
        ? [crear("h3", "", titulo), ...pares.map(([id, nota]) => linea(ficha(seccion, id), nota))]
        : [];
    const nombres = ["Vigor", "Mente", "Aguante", ...Object.values(ATRIBUTOS)];

    return apartado("Build recomendada",
        crear("p", "explica", montada.como),
        crear("h3", "", "Atributos (nivel 150)"),
        crear("p", "nota", `Empieza con el origen ${montada.clase}.`),
        filas(montada.atributos.map((valor, i) => [nombres[i], valor]), "dos"),
        ...grupo("Mano derecha", "armas", [montada.derecha]),
        ...grupo("Mano izquierda", "armas", montada.izquierda ? [montada.izquierda] : []),
        ...grupo("Armadura", "armaduras", montada.armadura.map(id => [id, ficha("armaduras", id).c])),
        ...grupo("Talismanes", "talismanes", montada.talismanes),
        ...grupo("Hechizos y encantamientos", "hechizos", montada.hechizos),
        ...grupo("Lágrimas del vial", "lagrimas", montada.lagrimas));
}

function pintarBuild(build) {
    const armas = armasDe(build);
    const notas = build.armas ?? {};
    const recomendada = pintarMontada(build.montada);
    recomendada.classList.add("montada");
    const partes = []; // las listas completas

    const propias = armas.filter(a => !(a.id in notas));
    const sueltas = armas.filter(a => a.id in notas);
    if (armas.length) {
        const seccion = apartado("Armas y escudos");
        if (propias.length) {
            seccion.append(crear("p", "nota", "Ya lo hacen de serie."), cuadricula("armas", propias));
        }
        seccion.append(...sueltas.map(a => linea(a, notas[a.id])));
        partes.push(seccion);
    }

    for (const [grupo, titulo] of [["armaduras", "Armaduras"], ["talismanes", "Talismanes"],
        ["hechizos", "Hechizos y encantamientos"], ["lagrimas", "Lágrimas del vial"]]) {
        const lista = SECCIONES[grupo].fichas.filter(f => f.id in build[grupo]);
        if (!lista.length) continue;
        partes.push(apartado(titulo, ...lista.map(f => linea(f, build[grupo][f.id]))));
    }

    /* Aquí termina la build recomendada: el título lo deja claro */
    const repertorio = crear("div", "repertorio");
    repertorio.append(crear("div", "filo"), crear("h2", "", `Todo el repertorio de ítems de ${build.n}`));

    const vista = crear("div");
    vista.append(crear("p", "frase", build.frase), recomendada,
        repertorio,
        ...partes);
    return vista;
}

/* El selector: un botón grande con la build puesta, que despliega la lista de todas */
function armaDe(build) {
    const img = imagen(SECCIONES.armas.fichas.find(f => f.id === build.montada.derecha[0]));
    if (img.alt) img.alt = ""; // el nombre de la build ya va al lado
    return img;
}

function desplegar(abierto) {
    const [actual, opciones] = vistas.menu.children;
    opciones.hidden = !abierto;
    actual.setAttribute("aria-expanded", abierto);
    actual.lastChild.textContent = abierto ? "Cerrar" : "Cambiar";
}

function crearSelector() {
    const menu = crear("div", "elegir");
    const actual = crearBoton("actual", undefined, () => desplegar(opciones.hidden));
    const opciones = crear("div", "opciones");
    opciones.id = "opciones";
    opciones.setAttribute("role", "group");
    opciones.setAttribute("aria-label", "Tipo de build");
    actual.setAttribute("aria-controls", opciones.id);
    opciones.append(...builds.builds.map(b => {
        const boton = crearBoton("opcion", undefined, () => {
            desplegar(false);
            elegirBuild(b.id);
        });
        boton.dataset.id = b.id;
        boton.append(armaDe(b), crear("span", "", b.n));
        return boton;
    }));
    menu.append(actual, opciones);
    return menu;
}

function mostrarBuilds(id) {
    const build = builds.builds.find(b => b.id === id) ?? builds.builds.find(b => b.id === elegida);
    elegida = build.id;

    vistas.menu ??= crearSelector();
    const [actual, opciones] = vistas.menu.children;
    const nombre = crear("span");
    nombre.append(crear("small", "", "Build"), crear("strong", "", build.n));
    actual.replaceChildren(armaDe(build), nombre, crear("em"));
    for (const boton of opciones.children) boton.setAttribute("aria-pressed", boton.dataset.id === elegida);
    desplegar(false);

    vistas[elegida] ??= pintarBuild(build);
    $("zona").replaceChildren(vistas.menu, vistas[elegida]);
}
