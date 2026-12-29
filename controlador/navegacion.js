"use strict";

/* Controlador: qué pantalla toca y qué pasa al tocar cada cosa. */

let actual = "armas";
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
    if (zona === "objetos") SECCIONES[actual].posicion = window.scrollY;
    else posiciones[pantalla] = window.scrollY;
}

function abrir(seccion, ficha) {
    guardarPosicion();
    $("buscador").blur();
    /* La ficha se queda en la parte de la app desde la que se abre */
    history.pushState({ desdeLista: true, zona }, "", `#${seccion}/${ficha.id}`);
    mostrar();
}

const inicioDe = parte => parte === "objetos" ? actual : parte;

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

/* Pinta lo que diga la dirección */
function mostrar() {
    volviendo = false;
    const [seccion, id] = location.hash.slice(1).split("/");
    const grupo = Object.hasOwn(GRUPOS, seccion) ? GRUPOS[seccion] : undefined;
    const ficha = id ? grupo?.fichas?.find(a => a.id === id) : undefined;

    /* Una ficha se queda en la parte desde la que se abrió */
    const desde = history.state?.zona ?? (seccion === "afiladores" ? "builds" : "objetos");
    zona = builds && (seccion === "builds" || (ficha && desde === "builds")) ? "builds" : "objetos";
    if (zona === "objetos") actual = Object.hasOwn(SECCIONES, seccion) ? seccion : actual;
    enFicha = Boolean(ficha);

    const objetos = zona === "objetos";
    for (const boton of $("pestanas").children) {
        boton.classList.toggle("activa", boton.dataset.seccion === actual);
    }
    for (const boton of $("barra").children) {
        boton.classList.toggle("activa", boton.dataset.zona === zona);
        boton.setAttribute("aria-current", boton.dataset.zona === zona ? "page" : "false");
    }
    $("pestanas").hidden = !objetos;
    $("formulario").hidden = !objetos;
    $("buscador").placeholder = SECCIONES[actual].buscar;
    $("buscador").value = SECCIONES[actual].consulta;
    $("listado").hidden = enFicha || !objetos;
    $("zona").hidden = enFicha || objetos;
    $("ficha").hidden = !enFicha;
    $("atras").hidden = !enFicha;
    $("fondo").style.backgroundImage = ficha?.img ? `url("${ficha.img}")` : "";

    if (ficha) {
        $("ficha").replaceChildren(...PINTAR[seccion](ficha));
        window.scrollTo(0, 0);
        return;
    }

    if (objetos) {
        pintarCategorias();
        pintarLista();
        window.scrollTo(0, SECCIONES[actual].posicion);
        return;
    }

    mostrarBuilds(id);
    pantalla = `builds/${elegida}`;
    window.scrollTo(0, posiciones[pantalla] ?? 0);
}

/* Barra de abajo: tocar la parte en la que se está lleva a su principio */
function irA(parte) {
    if (parte !== zona) return cambiarSeccion(inicioDe(parte));
    if (enFicha) volverALista();
    else window.scrollTo({ top: 0, behavior: "smooth" });
}
