"use strict";

/* Controlador: qué pantalla toca y qué pasa al tocar cada cosa. */

let actual = "armas"; // la lista que se está mirando
let pestana = "armas"; // la última pestaña de "Objetos", para volver a ella
let zona = "objetos";

let elegida = "sangrado"; // la build que se está mirando
const vistas = {}; // pantallas de builds ya montadas
const posiciones = {}; // y por dónde iba cada una

/* ---------- Navegación ----------
   La dirección es #seccion, #seccion/objeto o #builds/tipo, así funciona el gesto "atrás" del móvil. */

let volviendo = false;
let enFicha = false;
let pantalla = ""; // la build que se está viendo

/* Guarda por dónde iba la lista antes de salir de ella */
function guardarPosicion() {
    if (enFicha) return;
    if (zona === "builds") posiciones[pantalla] = window.scrollY;
    else SECCIONES[actual].posicion = window.scrollY;
}

function abrir(seccion, ficha) {
    guardarPosicion();
    $("buscador").blur();
    /* La ficha se queda en la parte de la app desde la que se abre */
    history.pushState({ desdeLista: true, zona }, "", `#${seccion}/${ficha.id}`);
    mostrar();
}

const inicioDe = parte => parte === "objetos" ? pestana : parte;

function volverALista() {
    if (history.state?.desdeLista) {
        if (!volviendo) history.back();
        volviendo = true;
    } else {
        history.replaceState(null, "", `#${inicioDe(zona)}`);
        mostrar();
    }
}

function cambiarSeccion(seccion) {
    guardarPosicion();
    history.replaceState(null, "", `#${seccion}`);
    mostrar();
}

/* Filtro de la fila de arriba */
function elegirCategoria(nombre, boton) {
    const s = SECCIONES[actual];
    s.categoria = nombre;
    s.posicion = 0;
    for (const otro of $("categorias").children) otro.classList.toggle("activa", otro === boton);
    pintarLista();
}

/* "3 en Hechizos →": la misma búsqueda, en otra pestaña */
function buscarEn(seccion) {
    SECCIONES[seccion].consulta = SECCIONES[actual].consulta;
    SECCIONES[seccion].categoria = "Todas";
    SECCIONES[seccion].posicion = 0;
    cambiarSeccion(seccion);
}

function elegirBuild(id) {
    if (id === elegida) return;
    guardarPosicion();
    posiciones[`builds/${id}`] = 0;
    history.replaceState(history.state, "", `#builds/${id}`);
    mostrar();
}

/* A qué parte de la app pertenece lo que dice la dirección */
function parteDe(seccion, ficha) {
    if (ficha) {
        /* Una ficha se queda en la parte desde la que se abrió */
        const desde = history.state?.zona;
        if (desde && (desde !== "builds" || builds)) return desde;
    }
    if (seccion === "builds") return builds ? "builds" : "objetos";
    if (Object.hasOwn(SECCIONES, seccion)) return SECCIONES[seccion].parte ?? "objetos";
    return "objetos";
}

/* Pinta lo que diga la dirección */
function mostrar() {
    volviendo = false;
    const [seccion, id] = location.hash.slice(1).split("/");
    const grupo = Object.hasOwn(SECCIONES, seccion) ? SECCIONES[seccion] : undefined;
    const ficha = id ? grupo?.fichas?.find(a => a.id === id) : undefined;

    zona = parteDe(seccion, ficha);
    enFicha = Boolean(ficha);
    const lista = zona === "objetos" || zona === "claves";
    if (zona === "claves") actual = "claves";
    if (zona === "objetos") {
        if (PESTANAS.includes(seccion)) pestana = seccion;
        actual = pestana;
    }

    for (const boton of $("pestanas").children) {
        boton.classList.toggle("activa", boton.dataset.seccion === actual);
    }
    for (const boton of $("barra").children) {
        boton.classList.toggle("activa", boton.dataset.zona === zona);
        boton.setAttribute("aria-current", boton.dataset.zona === zona ? "page" : "false");
    }
    /* La ficha va limpia: sin pestañas ni buscador */
    $("pestanas").hidden = zona !== "objetos" || enFicha;
    $("formulario").hidden = !lista || enFicha;
    if (lista) {
        $("buscador").placeholder = SECCIONES[actual].buscar;
        $("buscador").value = SECCIONES[actual].consulta;
    }
    $("listado").hidden = enFicha || !lista;
    $("zona").hidden = enFicha || zona !== "builds";
    $("ficha").hidden = !enFicha;
    $("atras").hidden = !enFicha;
    $("fondo").style.backgroundImage = ficha?.img ? `url("${ficha.img}")` : "";

    if (ficha) {
        $("ficha").replaceChildren(...PINTAR[seccion](ficha));
        window.scrollTo(0, 0);
        return;
    }

    if (lista) {
        pintarCategorias();
        pintarLista();
        window.scrollTo(0, SECCIONES[actual].posicion);
        return;
    }

    mostrarBuilds(id);
    pantalla = `builds/${elegida}`;
    window.scrollTo(0, posiciones[pantalla] ?? 0);
}

/* El iPhone no siempre recarga la app al volver a abrirla, así que se vuelve a mezclar aquí.
   Las listas que se quedaron a medias no se tocan, para no perder por dónde se iba. */
function mezclarOtraVez() {
    for (const id of PESTANAS) {
        const s = SECCIONES[id];
        const aLaVista = id === actual && zona === "objetos" && !enFicha;
        const aMedias = aLaVista ? window.scrollY > 50 : s.posicion > 50 || (enFicha && id === actual);
        if (aMedias) continue;
        s.mezcla = barajar(s.fichas);
        if (aLaVista) pintarLista();
    }
}

/* El nombre de arriba: la parte en la que se está, como recién abierta (primera pestaña, sin filtro ni búsqueda) */
function alInicio() {
    $("buscador").blur();
    if (zona === "builds") {
        elegida = builds.builds[0].id;
        for (const b of builds.builds) posiciones[`builds/${b.id}`] = 0;
    } else {
        if (zona === "objetos") pestana = PESTANAS[0];
        for (const id of zona === "objetos" ? PESTANAS : [zona]) {
            Object.assign(SECCIONES[id], { consulta: "", categoria: "Todas", posicion: 0 });
        }
    }
    history.replaceState(null, "", `#${zona === "builds" ? `builds/${elegida}` : inicioDe(zona)}`);
    mostrar();
}

/* Barra de abajo: tocar la parte en la que se está lleva a su principio */
function irA(parte) {
    if (parte !== zona) return cambiarSeccion(inicioDe(parte));
    if (enFicha) volverALista();
    else window.scrollTo({ top: 0, behavior: "smooth" });
}
