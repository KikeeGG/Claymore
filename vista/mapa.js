"use strict";

/* Vista: el mapa y el apartado de dónde se consigue. */

/* ---------- Dónde se consigue ----------
   Las explicaciones y los lugares están en modelo/datos/lugares.json; el mapa, troceado en recursos/mapa/.
   Las posiciones se miden en unidades del mapa original (9645 x 9119). */

const MAPA = { ancho: 9645, alto: 9119, trozo: 1024 };
const ZOOMS = [0.1, 0.22, 0.45]; // pasos de + y − (px por unidad), además del mapa entero
const RADIO_ZONA = 420; // círculo de las posiciones aproximadas
const CAPAS = { superficie: "Superficie", subsuelo: "Subsuelo" };

/* Un dibujo por tipo de sitio, en una rejilla de 24 x 24 */
const SITIOS = {
    cueva: ["Cueva", "M2 20C3 11 7 4 12 4s9 7 10 16ZM8 20c0-5 1.5-8 4-8s4 3 4 8"],
    catacumbas: ["Catacumbas", "M5 21V10a7 7 0 0 1 14 0v11M3 21h18M12 7v9M9 10h6"],
    tunel: ["Túnel o mina", "M4 9c5-6 11-6 16 0M12 5v1M13 6 6 20M11 6l7 14"],
    iglesia: ["Iglesia", "M12 2v6M9.5 4.500h5M5 21v-9l7-5 7 5v9ZM10 21v-4a2 2 0 0 1 4 0v4"],
    ruinas: ["Ruinas", "M3 21h18M6 21V6l2 2 2-3v16M15 21v-9l2-1 2 2v8"],
    cabana: ["Cabaña", "M3 11 12 4l9 7M5 10v11h14V10M10 21v-6h4v6"],
    pueblo: ["Aldea o pueblo", "M2 21v-8l5-4 5 4v8ZM12 21V9l5-5 5 5v12H12M7 21v-4M17 21v-5"],
    torre: ["Torre", "M7 21V9L5 7V3h3v2h2.500V3h3v2H16V3h3v4l-2 2v12ZM12 12v3M5 21h14"],
    castillo: ["Castillo o fortaleza", "M3 21V7h2V4h2v3h2v5h6V7h2V4h2v3h2v14ZM10 21v-4a2 2 0 0 1 4 0v4"],
    carcel: ["Cárcel eterna", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8 4.500v15M12 3v18M16 4.500v15"],
    arbol: ["Árbol Áureo pequeño", "M12 21v-9M12 16l-4-4M12 14l4-4M9 21h6M12 12c-5 0-8-2-7-5 0-3 3-5 7-4 4-1 7 1 7 4 1 3-2 5-7 5"],
    coliseo: ["Coliseo", "M3 21V9c2-6 16-6 18 0v12ZM3 13h18M7 21v-4a1.500 1.500 0 0 1 3 0v4M14 21v-4a1.500 1.500 0 0 1 3 0v4"],
    airelibre: ["Al aire libre", "M6 22V3M6 4h13l-4 4.500 4 4.500H6M3 22h7"]
};

function icono(tipo) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const trazo = document.createElementNS(svg.namespaceURI, "path");
    trazo.setAttribute("d", SITIOS[tipo][1]);
    svg.append(trazo);
    return svg;
}

const porcentaje = (valor, total) => `${valor / total * 100}%`;

/* marcas: [{ capa, x, y, tipo, nombre, aproximada }]. Se arrastra con el dedo como cualquier zona con scroll
   y se amplía pellizcando o con + y −. Con alPulsar van numeradas (marca.numero): el mapa empieza entero,
   para verlas todas, y la leyenda la pone quien lo pide */
function crearMapa(marcas, alPulsar) {
    const vista = crear("div", "mapa-vista");
    const lienzo = crear("div", "mapa-lienzo");
    vista.append(lienzo);
    vista.tabIndex = 0;
    vista.setAttribute("role", "group");
    vista.setAttribute("aria-label", "Mapa");

    let elegida = alPulsar ? null : marcas[0];
    let pedida = marcas[0].capa; // la capa que toca enseñar
    let escala = 0;
    let capa = "";
    const trozos = new Set();

    /* Escala en píxeles de pantalla por unidad del mapa: desde verlo entero hasta el último paso */
    const minima = () => Math.min(vista.clientWidth / MAPA.ancho, vista.clientHeight / MAPA.alto);
    const maxima = ZOOMS[ZOOMS.length - 1];
    const alMinimo = () => escala <= minima() * 1.01;

    /* Solo se piden los trozos que se ven; con el mapa lejos basta la vista general del fondo */
    function pintarTrozos() {
        if (escala * MAPA.ancho <= 1100) return;
        const lado = MAPA.trozo * escala;
        const rango = (desde, largo, total) => {
            const primero = Math.max(0, Math.floor((desde - 60) / lado));
            const ultimo = Math.min(Math.ceil(total / MAPA.trozo) - 1, Math.floor((desde + largo + 60) / lado));
            return Array.from({ length: Math.max(0, ultimo - primero + 1) }, (_, i) => primero + i);
        };
        for (const columna of rango(vista.scrollLeft, vista.clientWidth, MAPA.ancho)) {
            for (const fila of rango(vista.scrollTop, vista.clientHeight, MAPA.alto)) {
                const nombre = `${columna}_${fila}`;
                if (trozos.has(nombre)) continue;
                trozos.add(nombre);
                const x = columna * MAPA.trozo, y = fila * MAPA.trozo;
                const img = crear("img", "mapa-trozo");
                img.alt = "";
                img.draggable = false;
                img.onerror = () => { img.remove(); trozos.delete(nombre); };
                Object.assign(img.style, {
                    left: porcentaje(x, MAPA.ancho), top: porcentaje(y, MAPA.alto),
                    width: porcentaje(Math.min(MAPA.trozo, MAPA.ancho - x), MAPA.ancho),
                    height: porcentaje(Math.min(MAPA.trozo, MAPA.alto - y), MAPA.alto)
                });
                img.src = `recursos/mapa/${capa}/${nombre}.webp`;
                lienzo.prepend(img);
            }
        }
    }

    function pintarCapa() {
        if (capa === pedida) return;
        capa = pedida;
        trozos.clear();
        lienzo.style.backgroundImage = `url("recursos/mapa/${capa}.webp")`;
        lienzo.replaceChildren(...marcas.filter(m => m.capa === capa).flatMap(marca => {
            const en = { left: porcentaje(marca.x, MAPA.ancho), top: porcentaje(marca.y, MAPA.alto) };
            const pin = crearBoton(alPulsar ? "punto" : "pin", marca.numero, () => {
                elegir(marca);
                alPulsar?.(marca);
            });
            pin.setAttribute("aria-label", marca.nombre);
            if (marca === elegida) pin.classList.add("activa");
            if (!alPulsar) pin.append(icono(marca.tipo));
            Object.assign(pin.style, en);
            marca.pin = pin;
            if (!marca.aproximada) return [pin];
            const zona = crear("div", "zona");
            Object.assign(zona.style, en, { width: porcentaje(RADIO_ZONA * 2, MAPA.ancho) });
            return [zona, pin];
        }));
    }

    function dimensionar(nueva) {
        escala = Math.min(maxima, Math.max(minima(), nueva));
        lienzo.style.width = `${MAPA.ancho * escala}px`;
        lienzo.style.height = `${MAPA.alto * escala}px`;
        menos.disabled = alMinimo();
        mas.disabled = escala >= maxima * 0.99;
    }

    /* Deja en el centro el punto (x, y) del mapa */
    function colocar(x, y, nueva = escala) {
        dimensionar(nueva);
        vista.scrollLeft = x * escala - vista.clientWidth / 2;
        vista.scrollTop = y * escala - vista.clientHeight / 2;
        pintarTrozos();
    }

    /* Si la marca elegida está a la vista, el zoom va hacia ella; si se ha ido a otro lado, hacia el centro */
    function zoom(paso) {
        const izquierda = vista.scrollLeft / escala, arriba = vista.scrollTop / escala;
        const ancho = vista.clientWidth / escala, alto = vista.clientHeight / escala;
        const aLaVista = elegida && elegida.capa === capa && elegida.x >= izquierda && elegida.x <= izquierda + ancho
            && elegida.y >= arriba && elegida.y <= arriba + alto;
        const centro = elegida && (alMinimo() || aLaVista) ? [elegida.x, elegida.y] : [izquierda + ancho / 2, arriba + alto / 2];
        const pasos = [minima(), ...ZOOMS];
        const destino = paso > 0 ? pasos.find(n => n > escala * 1.01) : pasos.reverse().find(n => n < escala * 0.99);
        colocar(...centro, destino ?? escala);
    }

    function senalar() {
        for (const m of marcas) {
            m.boton.classList.toggle("activa", m === elegida);
            m.boton.setAttribute("aria-pressed", m === elegida);
            m.pin?.classList.toggle("activa", m === elegida);
        }
        for (const b of capas.children) b.setAttribute("aria-pressed", b.dataset.capa === pedida);
    }

    function elegir(marca) {
        elegida = marca;
        pedida = marca.capa;
        pintarCapa();
        colocar(marca.x, marca.y, !escala || alMinimo() ? ZOOMS[1] : escala);
        senalar();
    }

    /* La capa entera, sin ninguna marca elegida */
    function verCapa(nueva) {
        elegida = null;
        pedida = nueva;
        pintarCapa();
        colocar(MAPA.ancho / 2, MAPA.alto / 2, minima());
        senalar();
    }

    /* Con marcas en las dos capas, se puede pasar de una a otra */
    const capas = crear("div", "mapa-capas");
    const hay = alPulsar ? Object.keys(CAPAS).filter(c => marcas.some(m => m.capa === c)) : [];
    if (hay.length > 1) {
        capas.append(...hay.map(c => {
            const boton = crearBoton("", CAPAS[c], () => verCapa(c));
            boton.dataset.capa = c;
            return boton;
        }));
    }

    const menos = crearBoton("", "−", () => zoom(-1));
    const mas = crearBoton("", "+", () => zoom(1));
    menos.setAttribute("aria-label", "Alejar el mapa");
    mas.setAttribute("aria-label", "Acercar el mapa");
    const zooms = crear("div", "mapa-zoom");
    zooms.append(mas, menos);

    const leyenda = crear("div", "leyenda");
    if (!alPulsar) leyenda.append(...marcas.map(marca => {
        const textos = crear("span");
        const detalle = [SITIOS[marca.tipo][0], CAPAS[marca.capa].toLowerCase()];
        if (marca.aproximada) detalle.push("zona aproximada");
        textos.append(crear("strong", "", marca.nombre), crear("small", "", detalle.join(", ")));
        marca.boton = crearBoton("sitio", undefined, () => elegir(marca));
        marca.boton.append(icono(marca.tipo), textos);
        return marca.boton;
    }));

    vista.addEventListener("scroll", pintarTrozos, { passive: true });

    /* Con ratón se arrastra igual que con el dedo */
    let agarre = null;
    vista.addEventListener("pointerdown", e => {
        if (e.pointerType !== "mouse" || e.target.closest("button")) return;
        agarre = { x: e.clientX + vista.scrollLeft, y: e.clientY + vista.scrollTop };
        vista.setPointerCapture(e.pointerId);
    });
    vista.addEventListener("pointermove", e => {
        if (!agarre) return;
        vista.scrollLeft = agarre.x - e.clientX;
        vista.scrollTop = agarre.y - e.clientY;
    });
    for (const fin of ["pointerup", "pointercancel"]) vista.addEventListener(fin, () => { agarre = null; });

    /* Pellizco: el punto del mapa que queda entre los dos dedos los sigue mientras se separan o juntan */
    let pellizco = null;
    const dosDedos = ({ touches: [a, b] }) => ({
        separacion: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
        x: (a.clientX + b.clientX) / 2,
        y: (a.clientY + b.clientY) / 2
    });
    vista.addEventListener("touchstart", e => {
        if (e.touches.length !== 2) return;
        const { separacion, x, y } = dosDedos(e);
        const marco = lienzo.getBoundingClientRect();
        pellizco = { separacion, escala, x: (x - marco.left) / escala, y: (y - marco.top) / escala };
    }, { passive: true });
    vista.addEventListener("touchmove", e => {
        if (!pellizco || e.touches.length !== 2) return;
        e.preventDefault();
        const { separacion, x, y } = dosDedos(e);
        const marco = vista.getBoundingClientRect();
        dimensionar(pellizco.escala * separacion / pellizco.separacion);
        vista.scrollLeft = pellizco.x * escala - (x - marco.left - vista.clientLeft);
        vista.scrollTop = pellizco.y * escala - (y - marco.top - vista.clientTop);
        pintarTrozos();
    }, { passive: false });
    for (const fin of ["touchend", "touchcancel"]) {
        vista.addEventListener(fin, e => { if (e.touches.length < 2) pellizco = null; });
    }

    /* El tamaño no se sabe hasta que el mapa está en la página (y cambia al girar el móvil) */
    let ancho = 0;
    new ResizeObserver(() => {
        if (!vista.clientWidth || vista.clientWidth === ancho) return;
        ancho = vista.clientWidth;
        if (elegida) elegir(elegida);
        else verCapa(pedida);
    }).observe(vista);

    const caja = crear("div", "mapa");
    caja.append(vista, zooms);
    if (capas.children.length) caja.append(capas);
    return alPulsar ? [caja, elegir] : [caja, leyenda];
}

/* Objetos de los que hay varios (semillas, lágrimas...): un número en el mapa por cada sitio y la misma
   lista numerada debajo. El mapa se queda arriba mientras se recorre la lista */
function variasCopias({ nota, copias }) {
    const piezas = [];
    if (nota) piezas.push(crear("p", "via-donde", nota));
    const marcas = [];
    const filas = [];
    let region = "";
    let elegir;
    for (const { r, t, p, n } of copias) {
        if (r !== region) filas.push(crear("h3", "", region = r));
        const marca = p && { capa: p[0], x: p[1], y: p[2], numero: String(marcas.length + 1), nombre: t };
        const fila = p ? crearBoton("copia", undefined, () => elegir(marca)) : crear("div", "copia");
        fila.append(crear("b", "", marca ? marca.numero : ""), crear("span", "", n > 1 ? `${t} (hay ${n})` : t));
        if (marca) {
            marca.nombre = `${marca.numero}. ${t}`;
            marca.boton = fila;
            marcas.push(marca);
        }
        filas.push(fila);
    }
    const [mapa, alElegir] = crearMapa(marcas, marca => marca.boton.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    elegir = alElegir;
    mapa.classList.add("fijo");
    const lista = crear("div", "copias");
    lista.append(...filas);
    piezas.push(mapa, lista);
    return piezas;
}

/* "Lo suelta un enemigo" pasa a decir cuál, cuando la wiki lo dice */
function encabezado(tipo, enemigos = []) {
    if (!enemigos.length) return tipo;
    const varios = enemigos.length > 1;
    const verbo = varios ? "Lo sueltan" : "Lo suelta";
    return `${tipo.startsWith("A veces") ? "A veces " + verbo.toLowerCase() : verbo}: ${enemigos.join(" / ")}`;
}

function dondeConseguirlo(ficha) {
    const varias = copias[`${ficha.seccion}/${ficha.id}`];
    if (varias) {
        const caja = apartado("Dónde se consigue");
        caja.append(...variasCopias(varias));
        return [caja];
    }
    const entradas = lugares.objetos[`${ficha.seccion}/${ficha.id}`];
    if (!entradas) return [];
    const nombrado = t => t.replaceAll("@", ficha.n);
    const seccion = apartado("Dónde se consigue");

    const marcas = marcasDe(entradas);
    if (marcas.length) seccion.append(...crearMapa(marcas));

    for (const [tipo, donde, lineas, , , enemigos] of entradas) {
        const via = crear("div", "via");
        via.append(crear("h3", "", encabezado(tipo, enemigos)));
        if (donde) via.append(crear("p", "via-donde", nombrado(donde)));
        const lista = crear("ul");
        for (const [nivel, frase, traducida] of lineas) {
            const paso = crear("li", nivel ? "sub" : "", nombrado(frase));
            if (!traducida) paso.lang = "en";
            lista.append(paso);
        }
        via.append(lista);
        seccion.append(via);
    }
    if (!marcas.length && ficha.dlc) seccion.append(crear("p", "nota", "El mapa no cubre las zonas del DLC."));
    return [seccion];
}
