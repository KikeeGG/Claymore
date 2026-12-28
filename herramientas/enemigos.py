"""Qué enemigo suelta cada objeto.

Sale de los enemigos que enlaza la frase de la wiki ("Dropped by...") y, si no enlaza
ninguno, de la lista de botín de las páginas de enemigos. enemigos.json guarda los nombres
en español (los del DLC se quedan en inglés) y las correcciones revisadas a mano,
por "seccion/id#número de explicación"."""
import collections, json, pathlib, re
import comun

FICHERO = pathlib.Path(__file__).resolve().parent / "enemigos.json"
DE_BOTIN = ("Lo suelta un enemigo", "A veces lo sueltan enemigos")
FICHAS_DE_ENEMIGO = ("Enemy", "Boss", "Character")
MAXIMO = 6  # más enemigos que esto ya no ayuda a encontrar el objeto


def enlaces(texto):
    destinos = (d.strip() for d in re.findall(r"\[\[(?!File:|Image:)([^\]|#]+)", texto))
    return [d for d in destinos if d and not re.search(r"[:{}<>]", d)]


def botin(pagina):
    """Objetos que la página de un enemigo dice que suelta."""
    trozos = re.findall(r"\|\s*drops\s*=(.*?)(?=\n\s*\|\s*\w+\s*=|\n\}\})", pagina, re.S)
    tabla = re.search(r"==[^=\n]*Drops[^\n]*==\s*(\{\|.*?\|\})", pagina, re.S)
    # aquí valen los dos puntos: hay objetos como "Aspects of the Crucible: Tail"
    return {comun.clave(d) for t in trozos + ([tabla[1]] if tabla else [])
            for d in re.findall(r"\[\[([^\]|#]+)", t)}


def del_texto(entrada):
    """Enlaces de las frases que dicen quién lo suelta."""
    frases = [f for _, linea in entrada["lineas"] for f in re.split(r"(?<=[.!?])\s+(?=[A-Z\[])", linea)
              if re.search(r"drop|defeat|kill|obtained from|received from|invad", f, re.I)]
    return list(dict.fromkeys(d for f in frases[:2] for d in enlaces(f)))


def cargar(entradas):
    """entradas: [(clave, título del objeto, entrada con su tipo ya decidido)].
    Devuelve {clave: [nombres]} y {clave: tipo corregido}."""
    datos = json.loads(FICHERO.read_text(encoding="utf-8"))
    fichas = {}
    for plantilla in FICHAS_DE_ENEMIGO:
        fichas.update(comun.contenidos(comun.paginas_con(f"Template:Infobox {plantilla}")))
    suelta = collections.defaultdict(list)
    for titulo, pagina in fichas.items():
        if re.search(r"\{\{Infobox (?:Enemy|Boss)", pagina):
            for objeto in botin(pagina):
                suelta[objeto].append(titulo)

    de_botin = [e for e in entradas if e[2]["tipo"] in DE_BOTIN]
    paginas = comun.contenidos(sorted({d for *_, e in de_botin for d in del_texto(e)}))
    es_enemigo = {d for d, p in paginas.items() if re.search(r"\{\{Infobox (?:Enemy|Boss|Character)", p)}

    salida = {}
    for clave, titulo, entrada in de_botin:
        quien = [d for d in del_texto(entrada) if d in es_enemigo]
        if not quien:
            quien = suelta.get(comun.clave(titulo), [])
            quien = quien if len(quien) <= MAXIMO else []
        salida[clave] = quien
    sobran = (set(datos["correcciones"]) | set(datos["tipos"])) - {c for c, *_ in entradas}
    if sobran:
        print("correcciones que ya no encajan:", sorted(sobran))
    salida.update(datos["correcciones"])
    for clave in datos["tipos"]:
        salida.pop(clave, None)
    nombres = datos["nombres"]
    return ({c: list(dict.fromkeys(nombres.get(n, n) for n in q)) for c, q in salida.items() if q},
            datos["tipos"])
