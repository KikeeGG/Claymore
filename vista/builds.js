"use strict";

/* Vista: la pantalla de builds. */

/* ---------- Builds ---------- */

/* La build ya montada: qué llevar puesto, con qué atributos y cómo jugarla */
function pintarMontada(montada) {
    const ficha = (seccion, id) => GRUPOS[seccion].fichas.find(f => f.id === id);
    const grupo = (titulo, seccion, pares) => pares.length
        ? [crear("h3", "", titulo), ...pares.map(([id, nota]) => linea(ficha(seccion, id), nota))]
        : [];
    const nombres = ["Vigor", "Mente", "Aguante", ...Object.values(ATRIBUTOS)];

    return apartado("Build recomendada",
        crear("p", "explica", montada.como),
        crear("p", "nota", "Toca un objeto para ver dónde se consigue. Todo es del juego base."),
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
    const partes = [["Recomendada", recomendada]]; // [rótulo corto, sección]

    const propias = armas.filter(a => !(a.id in notas));
    const sueltas = armas.filter(a => a.id in notas);
    if (armas.length) {
        const seccion = apartado("Armas y escudos");
        if (propias.length) {
            seccion.append(crear("p", "nota", "Ya lo hacen de serie."), cuadricula("armas", propias));
        }
        seccion.append(...sueltas.map(a => linea(a, notas[a.id])));
        partes.push([`Armas ${armas.length}`, seccion]);
    }

    if (build.afinidad) {
        const [nombre, hoja] = build.afinidad;
        const otras = SECCIONES.armas.fichas.filter(a => builds.afinables.has(a.id) && !armas.includes(a));
        const herramientas = ["whetstoneknife", hoja].map(id => APARTE.afiladores.fichas.find(f => f.id === id));
        const seccion = apartado("Se lo puedes poner",
            crear("p", "explica", `Con estas dos cosas, en un lugar de gracia, puedes dar afinidad ${nombre} a muchas armas.`),
            ...herramientas.map(h => linea(h, h.ef)));

        /* Son más de doscientas: van plegadas y ordenadas por tipo, y se montan al abrirlas */
        const plegado = crear("details", "plegado");
        plegado.append(crear("summary", "", `Ver las ${otras.length} armas que admiten la afinidad`));
        plegado.addEventListener("toggle", () => {
            if (!plegado.open || plegado.childElementCount > 1) return;
            const tipos = [...new Set(otras.map(a => a.c))].sort((a, b) => a.localeCompare(b, "es"));
            plegado.append(...tipos.flatMap(tipo =>
                [crear("h3", "", tipo), cuadricula("armas", otras.filter(a => a.c === tipo))]));
        });
        seccion.append(plegado);
        partes.push(["Con afinidad", seccion]);
    }

    for (const [grupo, titulo, rotulo] of [["armaduras", "Armaduras", "Armaduras"], ["talismanes", "Talismanes", "Talismanes"],
        ["hechizos", "Hechizos y encantamientos", "Hechizos"], ["lagrimas", "Lágrimas del vial", "Lágrimas"]]) {
        const lista = GRUPOS[grupo].fichas.filter(f => f.id in build[grupo]);
        if (!lista.length) continue;
        partes.push([`${rotulo} ${lista.length}`, apartado(titulo, ...lista.map(f => linea(f, build[grupo][f.id])))]);
    }

    const saltos = crear("div", "saltos");
    saltos.append(...partes.map(([rotulo, seccion]) =>
        crearBoton("", rotulo, () => seccion.scrollIntoView({ behavior: "smooth", block: "start" }))));

    const vista = crear("div");
    vista.append(titular(build.n, build.frase), saltos, recomendada,
        crear("p", "explica resto", "Y aquí abajo, todo lo que mejora esta build, por si quieres cambiar algo."),
        ...partes.slice(1).map(([, seccion]) => seccion),
        crear("p", "nota final", "No salen las cosas que solo protegen de este daño o estado."));
    return vista;
}

function mostrarBuilds(id) {
    const build = builds.builds.find(b => b.id === id) ?? builds.builds.find(b => b.id === elegida);
    elegida = build.id;

    if (!vistas.menu) {
        vistas.menu = crear("div", "elegir");
        vistas.menu.setAttribute("role", "group");
        vistas.menu.setAttribute("aria-label", "Tipo de build");
        vistas.menu.append(...builds.builds.map(b => {
            const boton = crearBoton("categoria", b.n, () => elegirBuild(b.id));
            boton.dataset.id = b.id;
            return boton;
        }));
    }
    for (const boton of vistas.menu.children) {
        boton.classList.toggle("activa", boton.dataset.id === elegida);
        boton.setAttribute("aria-pressed", boton.dataset.id === elegida);
    }

    vistas[elegida] ??= pintarBuild(build);
    $("zona").replaceChildren(vistas.menu, vistas[elegida]);
}
