"""Genera modelo/datos/lugares.json: dónde se consigue cada objeto y en qué punto del mapa.

Las explicaciones salen del apartado "Acquisition" de eldenring.wiki.gg (CC BY-SA 4.0).
Los nombres de sitios, personajes y objetos son los oficiales en español. El resto de cada
frase se traduce a mano en traducciones.json; lo que falte se queda en inglés.

Con --pendientes FICHERO escribe las frases que aún no tienen traducción."""
import collections, json, pathlib, re, sys, urllib.parse
import comun
import enemigos

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SECCIONES = ("armas", "armaduras", "hechizos", "talismanes", "lagrimas", "claves")
SUFIJOS = ("weapon", "spell", "sorcery", "incantation", "talisman", "armor")
NOMBRES = ("PlaceName", "NpcName", "GoodsName", "MagicName", "AccessoryName", "ProtectorName", "WeaponName")


def fichas():
    for seccion in SECCIONES:
        datos = json.loads((comun.DATOS / f"{seccion}.json").read_text(encoding="utf-8"))
        extra = [datos["vial"]] if "vial" in datos else []
        for f in extra + datos.get("armas", datos.get("fichas")):
            yield seccion, f["id"], f.get("en") or f["n"]


def apartado(pagina):
    m = re.search(r"^==[^=\n]*?(?:\]\]|\s|==)\s*Acquisition[^\n]*==\s*$(.*?)(?=^==[^=]|\Z)", pagina, re.M | re.S | re.I)
    if not m:
        # Otras formas del mismo título: "=Acquisition=", "===Acquisition and use===", "Acquistion"
        m = re.search(r"^=+[^=\n]*Acqui?s?[a-z]*tion[^=\n]*=+\s*$(.*?)(?=^=|^\|-\||^</tabber>|\Z)", pagina, re.M | re.S | re.I)
    texto = m.group(1).strip() if m else ""
    # Algunas páginas separan el juego actual de una versión de pruebas: vale la primera
    return re.sub(r"<tabber>\s*\|-\|\s*Retail\s*=(.*?)\|-\|.*?</tabber>", r"\1", texto, flags=re.S)


def _a_mano(tipo, frase, donde="", enemigos=()):
    return [[tipo, donde, [[0, frase, 1]], None, 0, list(enemigos)]]


# Objetos cuya página de la wiki no dice dónde se consiguen (comprobado en la del conjunto o su ficha)
SIN_USAR = "No se puede conseguir: está en los archivos del juego, pero sin usar."
A_MANO = {f"armaduras/ragged{p}": _a_mano("Cómo se consigue", SIN_USAR) for p in ("armor", "gloves", "hat", "loincloth")}
A_MANO["hechizos/placidusaxsruin"] = _a_mano("Canje",
    "Canjea el Recuerdo del señor dragón con la Lectora de Dedos Enia en la Mesa Redonda.", "Mesa Redonda")
A_MANO["armaduras/cruciblehammerhelm"] = _a_mano("Lo suelta un enemigo",
    "Lo suelta la Caballera del crisol Devonia, justo al norte del lugar de gracia del este de las Ancient Ruins of Rauh, junto con su martillo.", "Ancient Ruins of Rauh, Land of the Tower", ("Crucible Knight Devonia",))
A_MANO["claves/stoneswordkey"] = _a_mano("Botín y compra",
    "Hay muchas repartidas por el mundo. Las Doncellas gemelas quiescentes de la Mesa Redonda venden hasta 3, a 4.000 runas cada una; "
    "Parches vende 1 en la Cueva de Agualóbrega por 5.000, y el Comerciante solitario de la Península del Llanto también tiene. "
    "Además se pueden elegir 2 como obsequio al crear el personaje.")
A_MANO["claves/ritualpot"] = _a_mano("Botín y compra",
    "Hay 10: Pidia, sirviente de los Caria, vende 1 por 1.500 runas y el Comerciante solitario de Montedrago otro por 3.000. "
    "Los otros 8 están en las Ruinas de Laskyar, la Academia de Raya Lucaria, Tarroburgo (2), la Tumba al borde de Auriza (2) "
    "y el Subsuelo de los marginados, entre otros sitios.")
# Piezas que se consiguen igual que otra de su conjunto
COPIAS = {
    "armaduras/veteranshelm": "armaduras/veteransarmor",
    "armaduras/noxgreaves": "armaduras/noxmonkarmor"
}


SIN_NOMBRE_OFICIAL = {
    "Fortified Manor": "Mansión fortificada",
    "Uhl Palace Ruins (North)": "Ruinas del palacio de Uhl (norte)",
    "Isolated Merchant's Shack (Weeping Peninsula)": "Cabaña del comerciante solitario (Península del Llanto)",
    "Isolated Merchant's Shack (Dragonbarrow)": "Cabaña del comerciante solitario (Montedrago)",
    "Artist's Shack (Liurnia)": "Cabaña del artista (Liurnia)",
    "Highway Lookout Tower (Altus Plateau)": "Atalaya de la calzada (Meseta Altus)",
    "Highway Lookout Tower (Liurnia)": "Atalaya de la calzada (Liurnia)",
    "Hallowhorn Grounds (South)": "Terreno Cornosacro (sur)",
    "Caelid Colosseum": "Coliseo de Caelid",
    "Limgrave Colosseum": "Coliseo de Necrolimbo",
}


def nombres_oficiales():
    textos = comun.cargar_textos()
    pares = {}
    for tabla in NOMBRES:
        ingles, espanol = textos["engus"].get(tabla, {}), textos["spaes"].get(tabla, {})
        for i, nombre in ingles.items():
            otro = espanol.get(i)
            if nombre and otro and "%null%" not in (nombre, otro) and "[ERROR]" not in nombre:
                pares.setdefault(comun.clave(nombre), otro.strip())
    for ingles, nuestro in SIN_NOMBRE_OFICIAL.items():
        pares.setdefault(comun.clave(ingles), nuestro)
    return pares


def sin_marcas(texto):
    texto = re.sub(r"<!--.*?-->|<ref[^>]*/>|<ref.*?</ref>|<gallery.*?</gallery>", "", texto, flags=re.S | re.I)
    texto = re.sub(r"^\{\|.*?^\|\}", "", texto, flags=re.S | re.M)  # tablas
    texto = re.sub(r"\[\[(?:File|Image|Archivo):(?:[^\[\]]|\[\[[^\]]*\]\])*\]\]", "", texto, flags=re.I)
    texto = re.sub(r"\{\{R\}\}\s*([\d,.]+)(?:\s*Runes)?", r"\1 Runes", texto)
    texto = re.sub(r"\{\{R\}\}", "Runes", texto)
    for _ in range(3):  # plantillas, de dentro hacia fuera
        texto = re.sub(r"\{\{(?:[^{}|]*\|)?([^{}|]*)\}\}", r"\1", texto)
    texto = re.sub(r"<br\s*/?>", "\n", texto)
    texto = re.sub(r"<[^>]+>|'{2,}", "", texto)
    return re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", texto)


def espanol(destino, rotulo, nombres):
    """Nombre oficial de un enlace [[destino|rotulo]]; si no lo hay, se deja como está."""
    if destino.startswith("Minor Erdtree (") and rotulo == destino:
        return "Árbol Áureo pequeño"
    posesivo = "'s" if rotulo.endswith("'s") else ""
    for candidato in (rotulo.removesuffix("'s"), rotulo.removesuffix("s"), destino.split("#")[0]):
        if comun.clave(candidato) in nombres:
            return nombres[comun.clave(candidato)] + posesivo
    return rotulo


def enlaces(texto, nombres):
    return re.sub(r"\[\[([^\]|]*)(?:\|([^\]]*))?\]\]",
                  lambda m: espanol(m[1], m[2] or m[1], nombres), texto)


# Lo que puede encabezar una explicación; cualquier otra negrita es parte de la frase
TIPOS = [("quest item / purchase", "Misión o compra"), ("quest", "Misión"), ("guaranteed drop", "Lo suelta un enemigo"),
         ("random drop", "A veces lo sueltan enemigos"), ("boss", "Recompensa de jefe"), ("drop", "A veces lo sueltan enemigos"),
         ("loot", "Botín"), ("purchas", "Se compra"), ("trade", "Canje"), ("communion", "Comunión dracónica"),
         ("start", "Equipo inicial"), ("origin", "Equipo inicial"), ("keepsake", "Obsequio al crear el personaje"),
         ("equip", "Lo lleva un personaje"), ("reward", "Recompensa")]


def tipo_de(cabecera):
    bajo = cabecera.lower()
    return next((es for en, es in TIPOS if en in bajo), None)


def tipo_por_texto(lineas):
    """Muchas páginas no ponen encabezado: se deduce de la primera frase."""
    texto = " ".join(c for _, c in lineas[:2]).lower()
    for patron, es in (("purchas|sold by|bought", "Se compra"), ("quest|questline", "Misión"),
                       ("trade|trading|remembrance", "Canje"), ("chance to drop|may drop|randomly", "A veces lo sueltan enemigos"),
                       ("dropped|drops|defeat|killing", "Lo suelta un enemigo"), ("found|located|chest|corpse|looted|picked up", "Botín")):
        if re.search(patron, texto):
            return es
    return "Cómo se consigue"


# Están cerca del sitio que nombra el texto, no dentro: en el mapa van como zona
APROXIMADOS = {"lagrimas/strengthknotcrystaltear", "lagrimas/intelligenceknotcrystaltear",
               "lagrimas/faithknotcrystaltear", "lagrimas/wingedcrystaltear"}

ORIGENES = {"Astrologer", "Bandit", "Confessor", "Hero", "Prisoner", "Prophet", "Samurai", "Vagabond",
            "Warrior", "Wretch"}

# Las páginas de las hojas de afilar no enlazan el sitio
SITIOS_FIJOS = {"claves/redhotwhetblade": ["Redmane Castle"],
                "claves/glintstonewhetblade": ["Academy of Raya Lucaria"]}
# Objetos clave que se consiguen de un vendedor o personaje: dónde está, según su página de la wiki.
# Los de "cerca" van además en APROXIMADOS y salen como zona
DONDE_ESTA = {
    "kalesbellbearing": ("Church of Elleh", False),
    "nomadicmerchantsbellbearing1": ("Saintsbridge", True),
    "nomadicmerchantsbellbearing2": ("Mistwood Outskirts", True),
    "nomadicmerchantsbellbearing3": ("Coastal Cave", True),
    "nomadicmerchantsbellbearing4": ("Castle Morne Rampart", True),
    "nomadicmerchantsbellbearing6": ("Bellum Church", True),
    "isolatedmerchantsbellbearing1": ("Isolated Merchant's Shack (Weeping Peninsula)", False),
    "isolatedmerchantsbellbearing2": ("Academy of Raya Lucaria", True),
    "isolatedmerchantsbellbearing3": ("Isolated Merchant's Shack (Dragonbarrow)", False),
    "hermitmerchantsbellbearing1": ("Hermit Merchant's Shack", False),
    "hermitmerchantsbellbearing3": ("Uhl Palace Ruins (North)", True),
    "imprisonedmerchantsbellbearing": ("Mohgwyn Dynasty Mausoleum", True),
    "pidiasbellbearing": ("Caria Manor", True),
    "seluvissbellbearing": ("Seluvis's Rise", False),
    "patchesbellbearing": ("Murkwater Cave", False),
    "sellensbellbearing": ("Waypoint Ruins Cellar", False),
    "dsbellbearing": ("Summonwater Village", True),
    "bernahlsbellbearing": ("Warmaster's Shack", False),
    "mirielsbellbearing": ("Church of Vows", False),
    "gostocsbellbearing": ("Stormveil Castle", True),
    "thopssbellbearing": ("Church of Irith", False),
    "rogiersbellbearing": ("Stormveil Castle", True),
    "blackguardsbellbearing": ("Boilprawn Shack", False),
    "gowrysbellbearing": ("Gowry's Shack", False),
}
# "* [[Limgrave]] (Fort Haight West)": el sitio va entre paréntesis y sin enlace
CABECERA_DE_SITIO = re.compile(r"^\*?\s*\[\[[^\]]*\]\]\s*\((.+)\)\s*$")

# Grupo de marcadores de la wiki -> icono del mapa
ICONOS = {"Cave": "cueva", "Catacombs": "catacumbas", "Hero'sGrave": "catacumbas", "Tunnels": "tunel",
          "Church": "iglesia", "Ruins": "ruinas", "UndergroundRuins": "ruinas", "EternalCity": "ruinas",
          "Shack": "cabana", "Village": "pueblo", "Town": "pueblo", "SunkenTown": "pueblo", "Rise": "torre",
          "DivineTower": "torre", "LookoutTower": "torre", "LegacyDungeon": "castillo", "OldCastle": "castillo",
          "Fort": "castillo", "Evergaol": "carcel", "MinorErdtree": "arbol", "Colosseum": "coliseo"}
# Hay marcas sin grupo propio; ahí el icono sale del nombre en inglés
ICONOS_POR_NOMBRE = [(r"\b(?:Cave|Grotto)\b", "cueva"), (r"Catacombs|Hero's Grave", "catacumbas"),
                     (r"\b(?:Tunnel|Mine)\b", "tunel"), (r"\b(?:Church|Cathedral|Chapel)\b", "iglesia"),
                     (r"\b(?:Ruins|Ruined)\b", "ruinas"), (r"\b(?:Shack|Hovel)\b", "cabana"),
                     (r"\b(?:Village|Town|Settlement)\b", "pueblo"), (r"\b(?:Tower|Rise)\b", "torre"),
                     (r"\b(?:Castle|Fort|Manor|Palace)\b", "castillo"), (r"\bEvergaol\b", "carcel")]
MAPAS = ("Map:ELDEN RING", "Map:Lands Between", "Map:Sites of Grace", "Map:Item Location - Maps")


def lugares_del_mapa(nombres):
    """clave(nombre en inglés) -> [mapa, x, y desde arriba, icono, nombre en español, es_región]"""
    lugares = {}
    for titulo, contenido in comun.contenidos(list(MAPAS)).items():
        for grupo, marcas in json.loads(contenido).get("markers", {}).items():
            tipo = grupo.split()[0]
            mapa = "subsuelo" if "Layer_GUGR" in grupo else "superficie"
            region = tipo.startswith("PlaceName") or tipo == "SubRegion"
            for m in marcas:
                ingles = (m.get("article") or m.get("name") or "").split("|")[0]
                if titulo == "Map:Item Location - Maps":
                    # De esta capa solo interesa dónde está cada fragmento de mapa
                    if "x" in m and m.get("name", "").startswith("Map: "):
                        lugares[comun.clave(m["name"])] = ["subsuelo" if "caves" in grupo else "superficie", round(m["x"]),
                            round(9119 - m["y"]), "airelibre", nombres.get(comun.clave(m["name"]), m["name"]), 0]
                    continue
                if not ingles or "x" not in m:
                    continue
                icono = ICONOS.get(tipo)
                if not icono and not region:
                    icono = next((i for patron, i in ICONOS_POR_NOMBRE if re.search(patron, ingles)), None)
                nombre = ("Árbol Áureo pequeño" if ingles.startswith("Minor Erdtree (")
                          else nombres.get(comun.clave(ingles), ingles))
                lugares.setdefault(comun.clave(ingles), [mapa, round(m["x"]), round(9119 - m["y"]),
                                   icono or "airelibre", nombre, int(region)])
    return lugares


def situar(entrada, lugares):
    """(clave del lugar, es aproximado). Solo se da por exacto lo que la explicación sitúa sin duda."""
    pista = comun.clave(entrada["pista"] or "")
    if pista in lugares and not lugares[pista][5]:
        return pista, 0
    cabecera = [comun.clave(s) for s in entrada["sitios"]]
    primero = lugares.get(cabecera[0]) if cabecera else None
    if primero and not primero[5]:
        return cabecera[0], 0
    # Si el encabezado solo dice la región (o nada), vale el sitio concreto que nombre el texto
    if not cabecera or (primero and primero[5]):
        for enlace in entrada["enlaces"]:
            k = comun.clave(enlace)
            if k in lugares and not lugares[k][5]:
                return k, 0
    for k in cabecera:
        if k in lugares:
            return k, 1
    return None, 0


# Restos de la wiki que no son parte de la explicación: enlaces a otros idiomas,
# categorías, pies de foto y avisos de contenido sin usar
RUIDO = re.compile(r"^[a-z]{2}:|^Category:|\.(?:png|jpe?g|webp)\s*(?:\||$)|^Unused Content$", re.I)

CABECERA = re.compile(r"^\s*(?:;|\*)?\s*'''\s*([^'\n]+?)\s*:?\s*'''\s*:?(.*)$")


def por_ejemplar(e):
    """De algunas lágrimas hay dos ejemplares ("A / B" y una línea por cada uno): una entrada por sitio."""
    partes = e["donde"].split(" / ")
    principales = [i for i, (nivel, _) in enumerate(e["lineas"]) if nivel == 0]
    if len(partes) < 2 or len(principales) != len(partes):
        return [e]
    cortes = principales + [len(e["lineas"])]
    return [{"tipo": e["tipo"], "donde": parte, "lineas": e["lineas"][cortes[i]:cortes[i + 1]]}
            for i, parte in enumerate(partes)]


def entradas(crudo):
    """[{tipo, donde: texto crudo de la cabecera, lineas: [(nivel, texto crudo)]}]"""
    salida = []
    for linea in re.sub(r"<!--.*?-->", "", crudo, flags=re.S).split("\n"):
        linea = linea.strip()
        if not linea or linea.startswith(("{|", "|", "!", "==", "[[File", "<gallery", "</gallery", "File:", "{{")):
            continue
        cabecera = CABECERA.match(re.sub(r"</?u>", "", linea))
        if cabecera and len(cabecera[1]) < 45:
            if tipo_de(cabecera[1]):
                salida.append({"tipo": tipo_de(cabecera[1]), "donde": cabecera[2], "lineas": []})
                continue
            if cabecera[1].startswith("[["):  # un sitio en negrita como encabezado
                salida.append({"tipo": "", "donde": cabecera[1], "lineas": []})
                continue
        if not salida:
            salida.append({"tipo": "", "donde": "", "lineas": []})
        nivel = len(linea) - len(linea.lstrip("*#:"))
        salida[-1]["lineas"].append((max(0, nivel - 1), linea.lstrip("*#: ")))
    return salida


def main():
    todas = list(fichas())
    titulos = sorted({t for *_, t in todas})
    paginas = comun.contenidos(titulos)
    crudos = {t: apartado(paginas.get(t, "")) for t in titulos}
    # Nombres repetidos: la página buena es "Nombre (weapon)", "(spell)"...
    otras = comun.contenidos([f"{t} ({s})" for t, c in crudos.items() if not c for s in SUFIJOS])
    for titulo, pagina in otras.items():
        base = comun.sin_sufijo(titulo)
        if not crudos[base] and apartado(pagina):
            crudos[base] = apartado(pagina)
    nombres = nombres_oficiales()

    objetos, frases, para_enemigos = {}, collections.OrderedDict(), []
    for seccion, ident, titulo in todas:
        lista = []
        leidas = entradas(crudos[titulo])
        if seccion == "lagrimas":
            leidas = [parte for e in leidas for parte in por_ejemplar(e)]
        for i, e in enumerate(leidas):
            # A veces la explicación entera va en la misma línea que el encabezado
            if seccion == "claves" and not e["lineas"] and re.search(r"[a-z]{3,} [a-z]{2,}", re.sub(r"\[\[[^\]]*\]\]", "", e["donde"])):
                e = {"tipo": e["tipo"], "donde": "", "lineas": [(0, e["donde"].strip())]}
            lineas = []
            for nivel, cruda in e["lineas"]:
                frase = enlaces(sin_marcas(cruda.replace("{{PAGENAME}}", titulo)), nombres)
                # El propio objeto pasa a ser "@", así las piezas de un conjunto comparten frase
                for propio in {titulo, nombres.get(comun.clave(titulo), titulo)}:
                    frase = re.sub(r"(?<!\w)" + re.escape(propio) + r"(?![\w])(?!\s+(?:[A-Z]|of\s))", "@", frase)
                frase = frase.replace("Logur, the @", "Logur, the Beast Claw")  # es un nombre propio
                frase = re.sub(r"\s+", " ", re.sub(r"\[\[|\]\]|\{\{|\}\}", "", frase)).strip()
                if re.search(r"[A-Za-z]{2}", frase) and not RUIDO.search(frase):
                    frases[frase] = frases.get(frase, 0) + 1
                    lineas.append([nivel, frase])
            enlazados = re.findall(r"\[\[([^\]|]*)(?:\|([^\]]*))?\]\]", e["donde"])
            # "Profeta" o "Confesor" no son sitios: ya lo dice la frase
            sitios = [destino for destino, _ in enlazados if destino not in ORIGENES]
            sitios = sitios or SITIOS_FIJOS.get(f"{seccion}/{ident}", [])
            pista = None
            if seccion == "claves" and not sitios:
                # El lugar de gracia de la cabecera solo sirve para marcar: la frase ya lo dice
                primera = CABECERA_DE_SITIO.match(crudos[titulo].split("\n")[0].strip())
                if ident in DONDE_ESTA:
                    sitios = [DONDE_ESTA[ident][0]]
                elif ident.startswith("map"):
                    pista = titulo.replace("Map ", "Map: ", 1)
                elif primera:
                    pista = re.sub(r"\[\[([^\]|]*)(?:\|[^\]]*)?\]\]", r"\1", primera[1])
            if lineas or sitios or pista:
                clave, tipo = f"{seccion}/{ident}#{i}", e["tipo"] or tipo_por_texto(e["lineas"])
                para_enemigos.append((clave, titulo, {"tipo": tipo, "lineas": e["lineas"]}))
                lista.append({"clave": clave, "tipo": tipo, "sitios": sitios, "lineas": lineas, "pista": pista,
                              "enlaces": re.findall(r"\[\[([^\]|#]+)", " ".join(c for _, c in e["lineas"]))})
        objetos[f"{seccion}/{ident}"] = lista
    quien, tipos = enemigos.cargar(para_enemigos)
    for e in (e for lista in objetos.values() for e in lista):
        e["tipo"] = tipos.get(e["clave"], e["tipo"])
        e["enemigos"] = quien.get(e["clave"], [])
    return objetos, frases, nombres


if __name__ == "__main__":
    objetos, frases, nombres = main()
    fichero = RAIZ / "herramientas" / "traducciones.json"
    traducciones = json.loads(fichero.read_text(encoding="utf-8")) if fichero.exists() else {}
    if "--pendientes" in sys.argv:
        faltan = [f for f in frases if f not in traducciones]
        pathlib.Path(sys.argv[-1]).write_text(json.dumps(faltan, ensure_ascii=False), encoding="utf-8")

    lugares = lugares_del_mapa(nombres)
    usados, salida = {}, {}
    for ident, lista in objetos.items():
        entradas_ficha = []
        for e in lista:
            k, aproximado = situar(e, lugares)
            if k and (ident in APROXIMADOS or DONDE_ESTA.get(ident.removeprefix("claves/"), ("", False))[1]):
                aproximado = 1
            if k:
                usados[k] = lugares[k][:5]
            donde = ", ".join(dict.fromkeys(espanol(s, s, nombres) for s in e["sitios"]))
            # Una frase sin traducir va tal cual, marcada con un 0
            lineas = [[n, traducciones.get(f, f), int(f in traducciones)] for n, f in e["lineas"]]
            entradas_ficha.append([e["tipo"], donde, lineas, k, aproximado, e["enemigos"]])
        if entradas_ficha:
            salida[ident] = entradas_ficha
    for ident, otra in COPIAS.items():
        salida.setdefault(ident, salida[otra])
    salida.update(A_MANO)  # lo revisado a mano manda
    comun.guardar(comun.DATOS / "lugares.json", {"v": 1, "lugares": usados, "objetos": salida})

    con_mapa = sum(any(e[3] for e in l) for l in salida.values())
    exactos = sum(any(e[3] and not e[4] for e in l) for l in salida.values())
    hechas = sum(f in traducciones for f in frases)
    print(f"objetos con explicación: {len(salida)} | con mapa: {con_mapa} (en un sitio concreto: {exactos})")
    botin = [e for l in salida.values() for e in l if e[0] in enemigos.DE_BOTIN]
    print(f"botín de enemigos con nombre: {sum(bool(e[5]) for e in botin)} de {len(botin)}")
    print(f"frases traducidas: {hechas} de {len(frases)} | lugares usados: {len(usados)}")
