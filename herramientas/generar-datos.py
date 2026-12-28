#!/usr/bin/env python3
"""Genera datos.json juntando tres fuentes:

- Requisitos, daño, escalado y efectos (incluye el DLC):
  https://github.com/ThomasJClark/elden-ring-weapon-calculator (MIT, (c) 2022 Tom Clark)
- Iconos, peso, crítico, bloqueo y descripción en inglés: https://eldenring.wiki.gg (CC BY-SA 4.0)
- Nombres y descripciones oficiales en español (solo juego base):
  https://github.com/elden-ring-data/msg

Uso:  python3 herramientas/generar-datos.py
"""
import json, re, unicodedata, urllib.parse, urllib.request

WIKI = "https://eldenring.wiki.gg/api.php?"
TEXTOS = "https://raw.githubusercontent.com/elden-ring-data/msg/HEAD/{}/item.msgbnd.dcx.json"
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


def bajar(url):
    peticion = urllib.request.Request(url, headers={"User-Agent": "Claymore (proyecto personal)"})
    with urllib.request.urlopen(peticion, timeout=90) as respuesta:
        return json.load(respuesta)


def clave(texto):
    sin_tildes = unicodedata.normalize("NFD", texto.lower())
    return re.sub(r"[^a-z0-9]", "", sin_tildes)


def wiki(**parametros):
    parametros.update(action="query", format="json", formatversion="2")
    return bajar(WIKI + urllib.parse.urlencode(parametros))


def lotes(lista, n=50):
    return (lista[i:i + n] for i in range(0, len(lista), n))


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
textos = {}
for idioma in ("engus", "spaes"):
    tablas = bajar(TEXTOS.format(idioma))
    textos[idioma] = {k.split("\\")[-1]: v for k, v in tablas.items()}
identificador = {clave(v): i for i, v in textos["engus"]["WeaponName.fmg"].items() if v}

# ---------- Wiki: páginas e iconos ----------
paginas = {}
for lote in lotes(list(originales)):
    d = wiki(prop="revisions", rvprop="content", rvslots="main", redirects=1, titles="|".join(lote))["query"]
    alias = {}
    for paso in ("normalized", "redirects"):
        alias.update({x["to"]: alias.get(x["from"], x["from"]) for x in d.get(paso, [])})
    for p in d["pages"]:
        if "revisions" in p:
            paginas[alias.get(p["title"], p["title"])] = p["revisions"][0]["slots"]["main"]["content"]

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
    m = re.search(r"\|[ \t]*image[ \t]*=[ \t]*([^\n|]+\.png)", paginas.get(nombre, ""), re.I)
    if clave(nombre) in ficheros:
        elegidos[nombre] = ficheros[clave(nombre)]
    elif m:
        elegidos[nombre] = "File:" + m[1].strip().replace("_", " ")

miniaturas = {}
for lote in lotes(list(elegidos.values())):
    for p in wiki(prop="imageinfo", iiprop="url", iiurlwidth=360, titles="|".join(lote))["query"]["pages"]:
        if "imageinfo" not in p:
            continue
        info = p["imageinfo"][0]
        miniaturas[p["title"]] = info.get("thumburl") or info["url"]


def campo(texto, nombre):
    m = re.search(rf"\|[ \t]*{nombre}[ \t]*=[ \t]*([^\n|}}]*)", texto, re.M)
    try:
        return float(m[1].strip()) if m else None
    except ValueError:
        return None


def descripcion(texto):
    m = re.search(r"\{\{Description\b.*?\|\s*EN\s*=(.*?)(?:\n\s*\|\s*\w+\s*=|\}\})", texto, re.S)
    if not m:
        return None
    t = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", m[1])
    t = re.sub(r"<br\s*/?>", "\n", t)
    t = re.sub(r"<[^>]+>|'{2,}|\{\{[^{}]*\}\}", "", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip() or None


def numero(v):
    return int(v) if v == int(v) else v


# ---------- Unión ----------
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
    if (fichero := elegidos.get(nombre)) in miniaturas:
        ficha["img"] = miniaturas[fichero]

    i = identificador.get(clave(nombre))
    oficial = i and textos["spaes"]["WeaponName.fmg"].get(i)
    if oficial:
        ficha.update(n=oficial, en=nombre)
    texto = i and textos["spaes"]["WeaponCaption.fmg"].get(i)
    if texto:
        ficha.update(txt=texto.strip(), es=1)
    elif (texto := descripcion(pagina)):
        ficha["txt"] = texto
    lista.append(ficha)

lista.sort(key=lambda a: clave(a["n"]))
with open("datos.json", "w", encoding="utf-8") as f:
    json.dump({"v": 2, "curvas": curvas, "armas": lista}, f, ensure_ascii=False, separators=(",", ":"))

print(f"{len(lista)} armas y escudos, {sum('dlc' in a for a in lista)} del DLC")
for campo_, etiqueta in (("img", "imagen"), ("peso", "peso"), ("txt", "descripción"), ("es", "español")):
    faltan = [a.get("en", a["n"]) for a in lista if campo_ not in a]
    print(f"sin {etiqueta}: {len(faltan)}", faltan[:12])
