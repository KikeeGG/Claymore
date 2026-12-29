"use strict";

/* Claymore · armas, armaduras, hechizos, talismanes y lágrimas de Elden Ring, dónde se consiguen
   y qué le va bien a cada build.

   Modelo: nombres fijos y las secciones de la app. */

const DANOS = { 0: "Físico", 1: "Magia", 2: "Fuego", 3: "Rayo", 4: "Sagrado" };
const ESTADOS = { 5: "Veneno", 6: "Podredumbre", 7: "Sangrado", 8: "Congelación", 9: "Sueño", 10: "Locura", 11: "Muerte" };
const ATRIBUTOS = { str: "Fuerza", dex: "Destreza", int: "Inteligencia", fai: "Fe", arc: "Arcano" };
const NEGACION = { fis: "Físico", gol: "Golpe", cor: "Tajo", per: "Perforante", mag: "Magia", fue: "Fuego", ray: "Rayo", sag: "Sagrado" };
const RESISTENCIAS = { inm: "Inmunidad", rob: "Robustez", con: "Concentración", vit: "Vitalidad" };
const CACHE_IMAGENES = "claymore-imagenes-v2";

/* categorias: orden fijo; si no se indica, alfabético. consulta/categoria/posicion recuerdan cada pestaña */
const SECCIONES = {
    armas: { nombre: "Armas", buscar: "Arma o escudo..." },
    armaduras: { nombre: "Armaduras", buscar: "Pieza de armadura...", categorias: ["Cabeza", "Pecho", "Brazos", "Piernas"] },
    hechizos: { nombre: "Hechizos", buscar: "Hechizo o encantamiento...", categorias: ["Hechicería", "Encantamiento"] },
    talismanes: { nombre: "Talismanes", buscar: "Talismán...", categorias: [] },
    lagrimas: { nombre: "Lágrimas", buscar: "Lágrima del vial...", categorias: ["Vida y PC", "Atributos", "Ataque", "Defensa", "Otras"] },
    /* No es una pestaña más: es su propia parte de la app */
    claves: { nombre: "Objetos clave", buscar: "Llave, medallón, esfera...", parte: "claves",
        categorias: ["Medallones", "Llaves", "Misiones", "Vendedores", "Forja", "Mejoras", "Herramientas", "Runas", "Mapas", "Libros", "Recetas"] }
};

/* Lo que no sale en las pestañas pero también tiene ficha */
const APARTE = { afiladores: {} };
const GRUPOS = { ...SECCIONES, ...APARTE };

/* Las pestañas de la parte "Objetos" */
const PESTANAS = Object.keys(SECCIONES).filter(id => !SECCIONES[id].parte);

/* Las partes de la app: los botones de la pantalla de inicio y de la barra de abajo */
const ZONAS = {
    objetos: ["Objetos", "recursos/iconos/barra-objetos.png"],
    builds: ["Builds", "recursos/iconos/barra-builds.png"],
    claves: ["Objetos clave", "recursos/iconos/barra-claves.png"]
};
