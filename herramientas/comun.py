"""Funciones que comparten los generadores de datos."""
import csv, functools, html, io, json, re, unicodedata, urllib.parse, urllib.request, zipfile

WIKI = "https://eldenring.wiki.gg/api.php?"
TEXTOS = "https://raw.githubusercontent.com/elden-ring-data/msg/HEAD/{}/item.msgbnd.dcx.json"
# Parámetros y nombres en inglés del juego 1.10 (anterior al DLC)
JUEGO_1_10 = "https://raw.githubusercontent.com/EldenRingDatabase/erdb/HEAD/src/erdb/data/gamedata/1.10.0.zip"


def descargar(url):
    peticion = urllib.request.Request(url, headers={"User-Agent": "Claymore (proyecto personal)"})
    with urllib.request.urlopen(peticion, timeout=90) as respuesta:
        return respuesta.read()


def bajar(url):
    return json.loads(descargar(url))


def sin_sufijo(titulo):
    """La wiki distingue páginas homónimas: "Beast Claw (spell)" -> "Beast Claw"."""
    return re.sub(r" \((?:spell|incantation|sorcery|talisman|weapon|armor)\)$", "", titulo, flags=re.I)


def clave(texto):
    sin_tildes = unicodedata.normalize("NFD", texto.lower())
    return re.sub(r"[^a-z0-9]", "", sin_tildes)


def wiki(**parametros):
    parametros.update(action="query", format="json", formatversion="2")
    return bajar(WIKI + urllib.parse.urlencode(parametros))


def lotes(lista, n=50):
    return (lista[i:i + n] for i in range(0, len(lista), n))


def paginas_con(plantilla):
    """Títulos de todas las páginas que usan una plantilla."""
    titulos, sigue = [], {}
    while True:
        d = wiki(list="embeddedin", eititle=plantilla, einamespace=0, eilimit="500", **sigue)
        titulos += [p["title"] for p in d["query"]["embeddedin"]]
        if "continue" not in d:
            return titulos
        sigue = d["continue"]


def contenidos(titulos):
    """Texto de cada página, con el título pedido como clave."""
    paginas = {}
    for lote in lotes(titulos):
        d = wiki(prop="revisions", rvprop="content", rvslots="main", redirects=1, titles="|".join(lote))["query"]
        alias = {}
        for paso in ("normalized", "redirects"):
            alias.update({x["to"]: alias.get(x["from"], x["from"]) for x in d.get(paso, [])})
        for p in d["pages"]:
            if "revisions" in p:
                paginas[alias.get(p["title"], p["title"])] = p["revisions"][0]["slots"]["main"]["content"]
    return paginas


def miniaturas(ficheros):
    """Dirección de una miniatura de 360 px para cada fichero "File:..." que exista."""
    urls = {}
    for lote in lotes(sorted(set(ficheros))):
        d = wiki(prop="imageinfo", iiprop="url", iiurlwidth=360, titles="|".join(lote))["query"]
        alias = {x["to"]: x["from"] for x in d.get("normalized", [])}
        for p in d["pages"]:
            if "imageinfo" in p:
                info = p["imageinfo"][0]
                urls[alias.get(p["title"], p["title"])] = info.get("thumburl") or info["url"]
    return urls


def imagen_de(pagina):
    """Fichero de imagen que declara la ficha de una página."""
    m = re.search(r"\|[ \t]*image[ \t]*=\s*(?:\[\[)?(?:File:)?([^\n|\]]+?\.(?:png|jpg|webp))", pagina, re.I)
    return "File:" + m[1].strip().replace("_", " ") if m else None


def dato(pagina, nombre):
    """Valor en texto de un campo de la ficha."""
    m = re.search(rf"\|[ \t]*{nombre}[ \t]*=\s*([^\n|}}]*)", pagina)
    return m[1].strip() if m else None


def numero(texto):
    try:
        v = float(str(texto).replace(",", ""))
    except ValueError:
        return None
    return int(v) if v == int(v) else v


def sin_enlaces(texto):
    """[[Página|texto]] -> texto."""
    return re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", texto)


def limpiar(texto):
    """Quita el marcado de la wiki."""
    t = sin_enlaces(re.sub(r"<!--.*?-->", "", texto, flags=re.S))
    t = re.sub(r"<br\s*/?>", "\n", t)
    t = re.sub(r"<[^>]+>|'{2,}|\{\{[^{}]*\}\}", "", t)
    t = re.sub(r"[ \t]+\n", "\n", t)
    return re.sub(r"\n{3,}", "\n\n", t).strip()


def descripcion(pagina):
    """Descripción en inglés: en la wiki va en "EN=" o repartida en "EN_line1=", "EN_line2="..."""
    inicio = re.search(r"\{\{Description\b", pagina)
    if not inicio:
        return None
    bloque = pagina[inicio.end():].split("\n}}")[0]
    partes = re.findall(r"\|\s*EN(?:_?line\d+)?\s*=(.*?)(?=\n?\s*\|\s*[A-Z]{2}(?:_?\w+)?\s*=|\}\}\s*$|\Z)", bloque, re.S)
    return limpiar("\n\n".join(p.strip() for p in partes)) or None


@functools.cache
def juego_1_10():
    return zipfile.ZipFile(io.BytesIO(descargar(JUEGO_1_10)))


def parametros(nombre):
    """Tabla de parámetros del juego, indexada por identificador."""
    texto = juego_1_10().read(f"{nombre}.csv").decode("utf-8-sig")
    return {fila["Row ID"]: fila for fila in csv.DictReader(io.StringIO(texto), delimiter=";")}


def cambiado_despues(pagina):
    """¿Registra la wiki un cambio en un parche posterior a los parámetros que tenemos?"""
    return bool(re.search(r"(?:Game Version/|Patch )1\.(?:1[1-9]|[2-9]\d)", pagina))


def cargar_textos():
    textos = {}
    for idioma in ("engus", "spaes"):
        tablas = bajar(TEXTOS.format(idioma))
        textos[idioma] = {k.split("\\")[-1].removesuffix(".fmg"): v for k, v in tablas.items()}
    textos["nuevos"] = {}
    for tabla in ("WeaponName", "ProtectorName", "AccessoryName", "GoodsName"):
        xml = juego_1_10().read(f"{tabla}.fmg.xml").decode("utf-8-sig")
        textos["nuevos"][tabla] = {i: html.unescape(n) for i, n in re.findall(r'<text id="(\d+)">([^<]*)</text>', xml)}
    return textos


def identificadores(textos, tabla):
    """Nombre en inglés (antiguo o nuevo) -> identificador del juego."""
    ids = {}
    for origen in ("nuevos", "engus"):
        for i, nombre in textos[origen][tabla].items():
            if nombre and nombre != "%null%" and not nombre.startswith("[ERROR]"):
                ids.setdefault(clave(nombre), i)
    return ids


def guardar(fichero, datos):
    with open(fichero, "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, separators=(",", ":"))
