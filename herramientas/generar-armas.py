#!/usr/bin/env python3
"""Genera modelo/datos/armas.json juntando tres fuentes:

- Requisitos, daño, escalado y efectos (incluye el DLC):
  https://github.com/ThomasJClark/elden-ring-weapon-calculator (MIT, (c) 2022 Tom Clark)
- Iconos, peso, crítico, bloqueo y descripción en inglés: https://eldenring.wiki.gg (CC BY-SA 4.0)
- Nombres y descripciones oficiales en español (solo juego base):
  https://github.com/elden-ring-data/msg

Uso:  python3 herramientas/generar-armas.py
"""
import re

from comun import (DATOS, marcar, bajar, cambiado_despues, cargar_textos, clave, contenidos, descripcion, guardar, imagen_de, miniaturas,
                   identificadores, parametros, wiki)

JUEGO = ("https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/"
         "master/public/regulation-vanilla-v1.17.js")

CATEGORIAS = {
    1: "Daga", 3: "Espada recta", 5: "Espadón", 7: "Espada colosal", 9: "Espada curva",
    11: "Espadón curvo", 13: "Katana", 14: "Espada doble", 15: "Estoque", 16: "Estoque pesado",
    17: "Hacha", 19: "Gran hacha", 21: "Martillo", 23: "Gran martillo", 24: "Mangual",
    25: "Lanza", 28: "Gran lanza", 29: "Alabarda", 31: "Guadaña", 35: "Puños", 37: "Garras",
    39: "Látigo", 41: "Arma colosal", 50: "Arco ligero", 51: "Arco", 53: "Gran arco",
    55: "Ballesta", 56: "Balista", 57: "Báculo", 61: "Sello sagrado", 65: "Escudo pequeño", 67: "Escudo mediano",
    69: "Gran escudo", 87: "Antorcha", 90: "Escudo punzante",
    88: "Cuerpo a cuerpo", 89: "Frasco de perfume", 91: "Hoja arrojadiza",
    92: "Hoja de revés", 93: "Espadón ligero", 94: "Gran katana", 95: "Garra de bestia",
}


# ---------- Datos del juego ----------
juego = bajar(JUEGO)


def letra(valor):
    return next((l for minimo, l in juego["scalingTiers"] if valor >= minimo), "-")


def curva(identificador):
    """Valor de la curva de escalado para cada nivel de atributo de 0 a 99."""
    etapas = juego["calcCorrectGraphs"][str(identificador)]
    valores = [0] * 100
    for atributo in range(1, 100):
        i = next((i for i in range(1, len(etapas)) if atributo <= etapas[i]["maxVal"]), len(etapas) - 1)
        antes, ahora = etapas[i - 1], etapas[i]
        r = max(0, min(1, (atributo - antes["maxVal"]) / (ahora["maxVal"] - antes["maxVal"])))
        if antes["adjPt"] > 0:
            r = r ** antes["adjPt"]
        elif antes["adjPt"] < 0:
            r = 1 - (1 - r) ** -antes["adjPt"]
        valores[atributo] = round(antes["maxGrowVal"] + (ahora["maxGrowVal"] - antes["maxGrowVal"]) * r, 5)
    return valores


curvas = {}


def hechizo(arma, nivel):
    """Lo necesario para que la app calcule el poder de hechizo según los atributos."""
    tipo = 1 if arma.get("sorceryTool") else 4
    correccion = juego["attackElementCorrects"][str(arma["attackElementCorrectId"])].get(str(tipo), {})
    grafica = arma.get("calcCorrectGraphIds", {}).get(str(tipo), 0)
    curvas.setdefault(str(grafica), curva(grafica))
    mejora = juego["reinforceTypes"][str(arma["reinforceTypeId"])]
    escalas = {}
    for atributo, valor in arma["attributeScaling"]:
        activo = correccion.get(atributo)
        if activo:
            factor = valor * mejora[nivel]["attributeScaling"][atributo]
            if activo is not True:
                factor = activo * mejora[nivel]["attributeScaling"][atributo]
            escalas[atributo] = round(factor, 5)
    return {"curva": str(grafica), "esc": escalas}


def a_nivel(arma, nivel):
    mejora = juego["reinforceTypes"][str(arma["reinforceTypeId"])][nivel]
    dano = {str(t): int(v * mejora["attack"].get(str(t), 0)) for t, v in arma["attack"] if t <= 4}
    desfases = [mejora.get(f"statusSpEffectId{i}", 0) for i in (1, 2, 3)]
    estados = {}
    for i, efecto in enumerate(arma.get("statusSpEffectParamIds", [])):
        if efecto:
            estados.update(juego["statusSpEffectParams"].get(str(efecto + desfases[i]), {}))
    escalado = {a: letra(v * mejora["attributeScaling"][a]) for a, v in arma["attributeScaling"]}
    ficha = {"d": dano, "e": estados, "s": escalado}
    if arma.get("sorceryTool") or arma.get("incantationTool"):
        ficha["h"] = hechizo(arma, nivel)
    return ficha


# Solo la versión normal de cada arma (sin afinidades) y sin "Unarmed"
originales = {}
for arma in juego["weapons"]:
    if arma["name"] == arma["weaponName"] and arma["weaponType"] in CATEGORIAS and arma["name"] != "Unarmed":
        originales[arma["name"]] = arma

# ---------- Textos oficiales en español ----------
textos = cargar_textos()
identificador = identificadores(textos, "WeaponName")

# ---------- Wiki: páginas e iconos ----------
paginas = contenidos(list(originales))
# Si el nombre lo comparten varias cosas, la ficha del arma está en "Nombre (weapon)"
homonimas = [n for n in originales if not re.search(r"\{\{Infobox (?:Weapon|Shield)", paginas.get(n, ""))]
paginas.update({t.removesuffix(" (weapon)"): p for t, p in contenidos([f"{n} (weapon)" for n in homonimas]).items()})

ficheros, sigue = {}, {}
while True:
    d = wiki(list="allimages", aiprefix="ER Icon ", ailimit="500", **sigue)
    for f in d["query"]["allimages"]:
        m = re.match(r"ER_Icon_(?:weapon|shield)_(.+)\.png$", f["name"], re.I)
        if m:
            ficheros[clave(m[1])] = "File:" + f["name"].replace("_", " ")
    if "continue" not in d:
        break
    sigue = d["continue"]

# Si no hay icono con el nombre habitual, se usa la imagen de la ficha de la wiki
elegidos = {}
for nombre in originales:
    if fichero := ficheros.get(clave(nombre)) or imagen_de(paginas.get(nombre, "")):
        elegidos[nombre] = fichero
urls = miniaturas(elegidos.values())


def campo(texto, nombre):
    m = re.search(rf"\|[ \t]*{nombre}[ \t]*=[ \t]*([^\n|}}]*)", texto, re.M)
    try:
        return float(m[1].strip()) if m else None
    except ValueError:
        return None


def numero(v):
    return int(v) if v == int(v) else v


# ---------- Unión ----------
ARMAS_1_10 = parametros("EquipParamWeapon")
lista = []
for nombre, arma in originales.items():
    maximo = len(juego["reinforceTypes"][str(arma["reinforceTypeId"])]) - 1
    ficha = {"id": clave(nombre), "n": nombre, "c": CATEGORIAS[arma["weaponType"]],
             "r": arma["requirements"], "max": maximo,
             "base": a_nivel(arma, 0), "tope": a_nivel(arma, maximo)}
    if arma.get("dlc"):
        ficha["dlc"] = 1

    pagina = paginas.get(nombre, "")
    for destino, origen in (("peso", "weight"), ("crit", "critical"), ("aguante", "guard_boost")):
        if (v := campo(pagina, origen)) is not None:
            ficha[destino] = numero(v)
    bloqueo = {str(i): numero(v) for i, t in enumerate(("physical", "magic", "fire", "lightning", "holy"))
               if (v := campo(pagina, t + "_guarded")) is not None}
    if bloqueo:
        ficha["bloqueo"] = bloqueo
    if (fichero := elegidos.get(nombre)) in urls:
        ficha["img"] = urls[fichero]

    i = identificador.get(clave(nombre))
    oficial = i and textos["spaes"]["WeaponName"].get(i)
    if oficial:
        ficha.update(n=oficial, en=nombre)
    if i in ARMAS_1_10 and not cambiado_despues(pagina):
        ficha["peso"] = numero(float(ARMAS_1_10[i]["weight"]))
    texto = i and textos["spaes"]["WeaponCaption"].get(i)
    if texto:
        ficha.update(txt=texto.strip(), es=1)
    elif (texto := descripcion(pagina)):
        ficha["txt"] = texto
    lista.append(ficha)

lista.sort(key=lambda a: clave(a["n"]))
for ficha in lista:
    marcar(ficha)
guardar(DATOS / "armas.json", {"v": 2, "curvas": curvas, "armas": lista})

print(f"{len(lista)} armas y escudos, {sum('dlc' in a for a in lista)} del DLC")
for campo_, etiqueta in (("img", "imagen"), ("peso", "peso"), ("txt", "descripción"), ("es", "español")):
    faltan = [a.get("en", a["n"]) for a in lista if campo_ not in a]
    print(f"sin {etiqueta}: {len(faltan)}", faltan[:12])
