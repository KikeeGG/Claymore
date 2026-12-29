"use strict";

/* Controlador: arranque de la app. */

/* ---------- Arranque ---------- */

async function iniciar() {
    try {
        await Promise.all([...Object.keys(SECCIONES).map(cargar), cargarLugares(), cargarBuilds()]);
    } catch (error) {
        console.error(error);
        $("estado").textContent = "No se han podido cargar los datos. Revisa la conexión y vuelve a abrir la app.";
        return;
    }

    $("estado").hidden = true;
    history.scrollRestoration = "manual";

    /* Si las builds no han cargado, no se ofrecen */
    const partes = Object.entries(ZONAS).filter(([parte]) => parte !== "builds" || builds);
    $("barra").replaceChildren(...partes.map(([parte, [nombre, dibujo]]) => {
        const boton = crearBoton("parte", undefined, () => irA(parte));
        boton.dataset.zona = parte;
        const icono = crear("img");
        icono.src = dibujo;
        icono.alt = "";
        boton.append(icono, crear("span", "", nombre));
        return boton;
    }));
    $("barra").style.gridTemplateColumns = `repeat(${partes.length}, 1fr)`;
    $("barra").hidden = false;

    $("pestanas").replaceChildren(...PESTANAS.map(id => {
        const s = SECCIONES[id];
        const boton = crearBoton("pestana", s.nombre, () => {
            /* Tocar la pestaña en la que se está lleva al principio de su lista */
            if (id === actual && !enFicha) window.scrollTo({ top: 0, behavior: "smooth" });
            else if (id === actual) volverALista();
            else cambiarSeccion(id);
        });
        boton.dataset.seccion = id;
        return boton;
    }));

    $("buscador").addEventListener("input", () => {
        const s = SECCIONES[actual];
        s.consulta = $("buscador").value;
        s.posicion = 0;
        if (enFicha) volverALista();
        else pintarLista();
    });

    $("formulario").addEventListener("submit", event => {
        event.preventDefault();
        const s = SECCIONES[actual];
        const consulta = clave(s.consulta);
        const [primera] = consulta ? coincidencias(actual, consulta, enFicha ? "Todas" : s.categoria) : [];
        if (primera && !enFicha) abrir(actual, primera);
        else $("buscador").blur();
    });

    $("atras").addEventListener("click", volverALista);
    window.addEventListener("popstate", mostrar);
    mostrar();

    /* Volver a la app después de un minuto fuera cuenta como abrirla de nuevo */
    let salida = 0;
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) salida = Date.now();
        else if (salida && Date.now() - salida > 60000) mezclarOtraVez();
    });

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./service-worker.js").catch(console.error);
    }
}

iniciar();

/* El iPhone no hace caso de "user-scalable=no": el pellizco sobre la página se anula aquí */
document.addEventListener("gesturestart", e => e.preventDefault());
