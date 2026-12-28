#!/usr/bin/env python3
"""Genera builds.json: qué beneficia a cada tipo de build y dónde hay hojas de afilar.

Las listas de armaduras, talismanes, hechizos y lágrimas están escritas aquí a mano, revisadas
una a una con sus descripciones y sus páginas de eldenring.wiki.gg. Solo entra lo que potencia
la build: lo que únicamente protege de ese daño o estado se queda fuera.

Las armas no están en la lista: la app las saca de armas.json (las que ya traen el daño o el
estado) y de "afinables" (las que admiten afinidades).

Cada objeto lleva una nota solo si su propio efecto no explica por qué está; si la nota está
vacía, la app enseña el efecto.

Uso:  python3 herramientas/generar-builds.py   (después, generar-lugares.py)
"""
import json, pathlib
from comun import (bajar, cargar_textos, clave, contenidos, descripcion, guardar, identificadores, imagen_de, miniaturas)

RAIZ = pathlib.Path(__file__).resolve().parent.parent
REGULACION = ("https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/"
              "master/public/regulation-vanilla-v1.17.js")
AFILADORES = ["Whetstone Knife", "Red-Hot Whetblade", "Sanctified Whetblade", "Glintstone Whetblade",
              "Black Whetblade"]


def fichas(seccion):
    datos = json.loads((RAIZ / f"{seccion}.json").read_text(encoding="utf-8"))
    return datos.get("armas", datos.get("fichas"))


def sin_nota(ids):
    return {i: "" for i in ids.split()}


ARCANO_ARMA = "Sube el arcano: en las armas que escalan con arcano, el efecto se acumula antes"
ARCANO_PIEZAS = {i: ARCANO_ARMA for i in
                 "silvertearmask maskofconfidence maraismask albinauricmask thiolliersmask thiolliersgarb highpriesthat"
                 .split()}
FE = "Sube la fe, que da fuerza a estos encantamientos"
FE_PIEZAS = {i: FE for i in "haligtreehelm haligtreeknighthelm sacredcrownhelm rulersmask".split()}
ENCANTAMIENTOS = {"flockscanvastalisman": "Más potencia en todos los encantamientos",
                  "faithfulscanvastalisman": "Más potencia en todos los encantamientos"}
GOLPES = "Los golpes seguidos suben el ataque, y cada golpe acumula más estado"

CORONAS = ("karolosglintstonecrown olivinusglintstonecrown twinsageglintstonecrown haimaglintstonecrown "
           "hierodasglintstonecrown lazuliglintstonecrown witchsglintstonecrown queenscrescentcrown")

# Hechicerías que no hacen daño mágico (todas las demás entran en "Magia")
NO_MAGICAS = set("scholarsshield thopssbarrier unseenform unseenblade frozenarmament rockblaster shatterearth "
                 "gelmirsfury magmashot roilingmagma rykardsrancor bladesofstone cherishingfingers lucidity starlight "
                 "miriamsvanishing eternaldarkness impenetrablethorns mantleofthorns fiasmist freezingmist "
                 "nightmaidensmist".split())
MAGICAS_DE_FE = "glintstonebreath smaragsglintstonebreath dragonice borealissmist ghostflamebreath"


def builds(hechicerias):
    return [
        {"id": "sangrado", "n": "Sangrado", "estado": "7", "afinidad": ["sangrienta", "blackwhetblade"],
         "frase": "Cada golpe acumula hemorragia; al llenarse la barra, el enemigo pierde de golpe parte de su vida.",
         "armaduras": {"whitemask": "", **ARCANO_PIEZAS,
                       "alberichsrobe": "Refuerza las hechicerías de espinas, que hacen sangrar",
                       "alberichspointedhat": "Refuerza las hechicerías de espinas, que hacen sangrar",
                       "alberichspointedhataltered": "Refuerza las hechicerías de espinas, que hacen sangrar"},
         "talismanes": {"lordofbloodsexultation": "", "outergodheirloom": ARCANO_ARMA},
         "hechizos": sin_nota("bloodflameblade bloodflametalons bloodboon swarmofflies briarsofsin "
                              "briarsofpunishment furiousbladeofansbach"),
         "lagrimas": {"thornycrackedtear": GOLPES, "dexterityknotcrystaltear":
                      "Muchas armas de sangrado son de destreza (katanas, dagas, garras)"}},
        {"id": "sagrado", "n": "Sagrado", "dano": "4", "afinidad": ["sagrada", "sanctifiedwhetblade"],
         "frase": "Daño sagrado: castiga a los que viven en la muerte.",
         "armaduras": {"radiantgoldmask": "", "circletoflight": "Potencia la luz de Miquella y sube la fe",
                       **FE_PIEZAS},
         "talismanes": {"sacredscorpioncharm": "", "twofingersheirloom": FE, **ENCANTAMIENTOS},
         "hechizos": sin_nota("ordersblade blackblade litanyofproperdeath discusoflight tripleringsoflight "
                              "radagonsringsoflight eldenstars goldenarcs giantgoldenarc wrathofgold lawofcausality "
                              "aspectsofthecruciblebloom wrathfromafar lightofmiquella multilayeredringoflight spira "
                              "watchfulspirit"),
         "lagrimas": {"holyshroudingcrackedtear": "", "faithknotcrystaltear": FE}},
        {"id": "congelacion", "n": "Congelación", "estado": "8",
         "afinidad": ["de congelación", "glintstonewhetblade"],
         "frase": "Al llenarse la barra, el enemigo pierde vida de golpe y durante un rato recibe más daño.",
         "armaduras": {"snowwitchhat": ""},
         "talismanes": {},
         "hechizos": sin_nota("frozenarmament glintstoneicecrag freezingmist zamoricestorm adulasmoonblade "
                              "rannisdarkmoon explosiveghostflame frozenlightningspear dragonice borealissmist "
                              "ghostflamebreath ringsofspectrallight massofputrescence vortexofputrescence"),
         "lagrimas": {"intelligenceknotcrystaltear": "La afinidad de congelación escala con inteligencia",
                      "thornycrackedtear": GOLPES}},
        {"id": "podredumbre", "n": "Podredumbre", "estado": "6",
         "frase": "La putrefacción roja quita vida poco a poco, mucho más rápido que el veneno.",
         "armaduras": {"mushroomcrown": ""},
         "talismanes": {"kindredofrotsexultation": "", "outergodheirloom": ARCANO_ARMA},
         "hechizos": sin_nota("scarletaeonia rottenbreath ekzykessdecay rottenbutterflies pestthreadspears"),
         "lagrimas": {"thornycrackedtear": GOLPES}},
        {"id": "veneno", "n": "Veneno", "estado": "5", "afinidad": ["venenosa", "blackwhetblade"],
         "frase": "El veneno quita vida poco a poco mientras el enemigo sigue luchando.",
         "armaduras": {"mushroomcrown": "", **ARCANO_PIEZAS},
         "talismanes": {"kindredofrotsexultation": "", "outergodheirloom": ARCANO_ARMA},
         "hechizos": sin_nota("poisonarmament poisonmist"),
         "lagrimas": {"thornycrackedtear": GOLPES}},
        {"id": "locura", "n": "Locura", "estado": "10",
         "frase": "Solo afecta a los Sinluz (otros jugadores y algunos personajes): les quita vida y PC de golpe.",
         "armaduras": {"blackdumpling": ""},
         "talismanes": {"agedonesexultation": "", "outergodheirloom": ARCANO_ARMA},
         "hechizos": sin_nota("theflameoffrenzy frenziedburst howlofshabriri inescapablefrenzy unendurablefrenzy "
                              "midrasflameoffrenzy"),
         "lagrimas": {"faithknotcrystaltear": "Los encantamientos de locura escalan con fe"}},
        {"id": "sueno", "n": "Sueño", "estado": "9",
         "frase": "Aturde a muchos enemigos y a los más débiles los deja dormidos.",
         "armaduras": dict(ARCANO_PIEZAS),
         "talismanes": {"sttrinassmile": "", "outergodheirloom": ARCANO_ARMA},
         "hechizos": {},
         "lagrimas": {"thornycrackedtear": GOLPES}},
        {"id": "muerte", "n": "Muerte", "estado": "11",
         "frase": "La plaga de muerte mata al instante, pero solo a los Sinluz: a otros jugadores, no a los enemigos.",
         "armas": {"eclipseshotel": "Su habilidad (Llamarada de la muerte) añade la plaga de muerte"},
         "armaduras": {},
         "talismanes": {},
         "hechizos": sin_nota("fiasmist deathlightning"),
         "lagrimas": {}},
        {"id": "fuego", "n": "Fuego", "dano": "2", "afinidad": ["ígnea o llameante", "redhotwhetblade"],
         "frase": "Daño de fuego: bueno contra la carne, los árboles y lo que arde.",
         "armaduras": {"wingedserpenthelm": "Potencia las habilidades de los Caballeros del Fuego",
                       "fireknightarmor": "Potencia los encantamientos de la llama de Messmer",
                       "messmershelm": "Potencia la llama de Messmer y sus caballeros",
                       "messmershelmaltered": "Potencia la llama de Messmer y sus caballeros",
                       "godskinnoblerobe": "Refuerza Presencia noble, que hace daño de fuego"},
         "talismanes": {"firescorpioncharm": "", "talismanofthedread": "Potencia el magma", **ENCANTAMIENTOS},
         "hechizos": sin_nota("catchflame flamesling burnoflame oflame surgeoflame whirloflame flamefalluponthem "
                              "giantsflametakethee flameofthefellgod flamegrantmestrength firesdeadlysin dragonfire "
                              "agheelsflame magmabreath theodorixsmagma placidusaxsruin blackflame scouringblackflame "
                              "blackflameritual blackflameblade bloodflameblade bloodflametalons bloodboon "
                              "noblepresence aspectsofthecruciblebreath theflameoffrenzy frenziedburst "
                              "inescapablefrenzy unendurablefrenzy magmashot roilingmagma rykardsrancor gelmirsfury "
                              "baylesflamelightning baylestyranny fireserpent messmersorb midrasflameoffrenzy "
                              "rainoffire furiousbladeofansbach"),
         "lagrimas": {"flameshroudingcrackedtear": "", "faithknotcrystaltear": FE,
                      "oilsoakedtear": "Empapa de aceite a los enemigos cercanos (y a ti): el fuego les hace más daño"}},
        {"id": "rayo", "n": "Rayo", "dano": "3", "afinidad": ["fulgurante", "sanctifiedwhetblade"],
         "frase": "Daño de rayo: bueno contra dragones, armaduras de metal y enemigos mojados.",
         "armaduras": {i: "Potencia el culto del dragón antiguo de la capital (rayo)" for i in
                       "deathknighthelm deathknightarmor deathknightgauntlets deathknightgreaves".split()},
         "talismanes": {"lightningscorpioncharm": "", **ENCANTAMIENTOS},
         "hechizos": sin_nota("lightningspear lightningstrike honedbolt electrifyarmament vykesdragonbolt "
                              "dragonboltblessing ancientdragonslightningspear ancientdragonslightningstrike "
                              "fortissaxslightningspear frozenlightningspear lansseaxsglaive placidusaxsruin "
                              "deathlightning electrocharge knightslightningspear baylesflamelightning "
                              "baylestyranny"),
         "lagrimas": {"lightningshroudingcrackedtear": "", "faithknotcrystaltear": FE}},
        {"id": "magia", "n": "Magia", "dano": "1", "afinidad": ["mágica", "glintstonewhetblade"],
         "frase": "Daño mágico: hechicerías y armas que tiran de la inteligencia.",
         "armaduras": {**sin_nota(CORONAS),
                       "azursglintstonecrown": "Potencia los hechizos de la corriente primigenia de Azur",
                       "lusatsglintstonecrown": "Potencia los hechizos de la corriente primigenia de Lusat",
                       "greathood": "", "envoycrown": "Potencia los hechizos de burbujas",
                       "salzashood": "Sube la inteligencia", "highpriesthat": "Sube la inteligencia y el arcano",
                       **{i: "Refuerza las habilidades de piedras refulgentes" for i in
                          "spellbladespointedhat spellbladestravelingattire spellbladestravelingattirealtered "
                          "spellbladestrousers".split()}},
         "talismanes": {"magicscorpioncharm": "", "gravenmasstalisman": "", "gravenschooltalisman": "",
                        "stargazerheirloom": ""},
         "hechizos": sin_nota(" ".join(hechicerias) + " " + MAGICAS_DE_FE),
         "lagrimas": {"magicshroudingcrackedtear": "", "intelligenceknotcrystaltear": "",
                      "ceruleanhiddentear": "Diez segundos lanzando hechizos sin gastar PC"}},
    ]


def afinables():
    """Identificadores de las armas que admiten cambiar de afinidad."""
    juego = bajar(REGULACION)
    nombres = {a["weaponName"] for a in juego["weapons"] if a.get("affinityId", -1) > 0}  # -1: arma única
    ids = sorted(a["id"] for a in fichas("armas") if (a.get("en") or a["n"]) in nombres)
    print(f"armas con afinidades: {len(ids)} de {len(nombres)} en el juego")
    return ids


def afiladores():
    textos = cargar_textos()
    es = textos["spaes"]
    ids = identificadores(textos, "GoodsName")
    paginas = contenidos(AFILADORES)
    urls = miniaturas(imagen_de(paginas[t]) for t in AFILADORES)
    salida = []
    for titulo in AFILADORES:
        i = ids[clave(titulo)]
        ficha = {"id": clave(titulo), "n": es["GoodsName"][i].strip(), "en": titulo,
                 "txt": es["GoodsCaption"][i].strip(), "es": 1, "ef": es["GoodsInfo"][i].strip(), "efes": 1}
        if url := urls.get(imagen_de(paginas[titulo])):
            ficha["img"] = url
        salida.append(ficha)
    return salida


def main():
    por_seccion = {s: {f["id"] for f in fichas(s)} for s in ("armas", "armaduras", "talismanes", "hechizos",
                                                             "lagrimas")}
    hechicerias = [h["id"] for h in fichas("hechizos") if h["c"] == "Hechicería" and h["id"] not in NO_MAGICAS]
    lista = builds(hechicerias)

    errores = [f"{b['id']}/{s}/{i}" for b in lista for s, ids in por_seccion.items()
               for i in b.get(s, {}) if i not in ids]
    errores += [i for i in NO_MAGICAS if i not in por_seccion["hechizos"]]
    if errores:
        raise SystemExit(f"Identificadores que no existen: {errores}")

    guardar(RAIZ / "builds.json", {"v": 1, "builds": lista, "afinables": afinables(), "afiladores": afiladores()})
    for b in lista:
        print(f"{b['n']}: " + ", ".join(f"{len(b.get(s, {}))} {s}" for s in por_seccion))


if __name__ == "__main__":
    main()
