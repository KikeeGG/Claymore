#!/usr/bin/env python3
"""Genera modelo/datos/builds.json: qué beneficia a cada tipo de build y dónde hay hojas de afilar.

Las listas de armaduras, talismanes, hechizos y lágrimas están escritas aquí a mano, revisadas
una a una con sus descripciones y sus páginas de eldenring.wiki.gg. Solo entra lo que potencia
la build: lo que únicamente protege de ese daño o estado se queda fuera.

Las armas no están en la lista: la app las saca de modelo/datos/armas.json (las que ya traen el daño o el
estado) y de "afinables" (las que admiten afinidades).

Cada objeto lleva una nota solo si su propio efecto no explica por qué está; si la nota está
vacía, la app enseña el efecto.

Uso:  python3 herramientas/generar-builds.py   (después, generar-lugares.py)
"""
import json
from comun import (DATOS, bajar, cargar_textos, clave, contenidos, descripcion, guardar, identificadores, imagen_de, miniaturas)

REGULACION = ("https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/"
              "master/public/regulation-vanilla-v1.17.js")
AFILADORES = ["Whetstone Knife", "Red-Hot Whetblade", "Sanctified Whetblade", "Glintstone Whetblade",
              "Black Whetblade"]


def fichas(seccion):
    datos = json.loads((DATOS / f"{seccion}.json").read_text(encoding="utf-8"))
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


# ---------------------------------------------------------------------------
# La build recomendada de cada tipo, elegida a mano contrastando guías (diciembre de 2026).
# Toda es del juego base y para nivel 150. main() comprueba nivel, requisitos y peso.

# Atributos con los que empieza cada origen, en el orden de ORDEN
ORDEN = ("vig", "men", "agu", "str", "dex", "int", "fai", "arc")
ORIGENES = {
    "Samurái": (12, 11, 13, 12, 15, 9, 8, 8),
    "Guerrero": (11, 12, 11, 10, 16, 10, 8, 9),
    "Astrólogo": (9, 15, 9, 8, 12, 16, 7, 9),
    "Confesor": (10, 13, 10, 12, 12, 9, 14, 9),
    "Profeta": (10, 14, 8, 11, 10, 7, 16, 10),
    "Preso": (11, 12, 11, 11, 14, 14, 6, 9),
    "Bandido": (10, 11, 10, 9, 13, 9, 8, 14),
}
NIVEL = 150
# Carga máxima según el aguante (tabla de la wiki), solo para los valores que se usan
CARGA = {22: 67.2, 25: 72.0, 28: 75.2, 30: 77.6}
# Los talismanes que suben la carga, y los que no se pueden conseguir a la vez en la misma partida
SUBE_CARGA = {"erdtreesfavor2": 1.08}
INCOMPATIBLES = [{"rottenwingedswordinsignia", "millicentsprosthesis"}]


def montada(clase, atributos, derecha, izquierda, armadura, talismanes, lagrimas, como, hechizos=()):
    """Cada objeto es (id, por qué), y la armadura, los cuatro identificadores."""
    return {"clase": clase, "atributos": list(atributos), "derecha": list(derecha),
            "izquierda": list(izquierda) if izquierda else None, "armadura": armadura.split(),
            "talismanes": [list(t) for t in talismanes], "hechizos": [list(h) for h in hechizos],
            "lagrimas": [list(t) for t in lagrimas], "como": como}


ALEXANDER = ("shardofalexander", "Más daño con la habilidad del arma")
TORTUGA = ("greenturtletalisman", "Recuperas antes la resistencia")
ROTA = ("rottenwingedswordinsignia", "Los golpes seguidos hacen cada vez más daño")
OPALINA = ("opalinehardtear", "Recibes menos daño durante un rato")

MONTADAS = {
    "sangrado": montada(
        "Samurái", (55, 18, 28, 14, 40, 9, 8, 57),
        ("riversofblood", "Su habilidad (Occisadora) lanza tajos de sangre"),
        ("uchigatana", "Con las dos katanas a la vez se llena antes la barra de sangre"),
        "whitemask ragingwolfarmor ragingwolfgauntlets ragingwolfgreaves",
        [("lordofbloodsexultation", "Más daño cuando hay una hemorragia"), ROTA, ALEXANDER, TORTUGA],
        [("thornycrackedtear", "Los golpes seguidos suben el ataque"),
         ("dexterityknotcrystaltear", "Más destreza durante un rato")],
        "Pégate al enemigo y golpea sin parar con las dos katanas. Cuando se abra, usa Occisadora. "
        "Cada hemorragia le quita un buen trozo de vida."),
    "sagrado": montada(
        "Confesor", (55, 28, 28, 18, 21, 9, 61, 9),
        ("goldenordergreatsword", "Su habilidad (Establecer orden) lanza daño sagrado"),
        ("erdtreeseal", "Para lanzar los encantamientos"),
        "haligtreeknighthelm carianknightarmor carianknightgauntlets carianknightgreaves",
        [("sacredscorpioncharm", "Más daño sagrado, pero recibes algo más de daño"), ALEXANDER,
         ("flockscanvastalisman", "Encantamientos más potentes"), TORTUGA],
        [("holyshroudingcrackedtear", "Más daño sagrado durante un rato"), OPALINA],
        "Antes de un jefe, lanza Juramento dorado. De cerca, golpea con el espadón; de lejos, usa Establecer orden. "
        "Si tienes poca vida, cúrate con Curación de Árbol Áureo.",
        [("goldenvow", "Sube el ataque y la defensa"), ("erdtreeheal", "Cura mucha vida")]),
    "congelacion": montada(
        "Astrólogo", (50, 30, 25, 16, 12, 80, 7, 9),
        ("darkmoongreatsword", "Su habilidad (Espadón de luz lunar) congela"),
        ("carianregalscepter", "Para lanzar las hechicerías"),
        "snowwitchhat snowwitchrobe carianknightgauntlets snowwitchskirt",
        [ALEXANDER, ("magicscorpioncharm", "Más daño mágico, pero recibes algo más de daño"),
         ("carianfiligreedcrest", "Las habilidades gastan menos PC"),
         ("dragoncrestgreatshieldtalisman", "Recibes mucho menos daño físico")],
        [("magicshroudingcrackedtear", "Más daño mágico durante un rato"), OPALINA],
        "Activa Espadón de luz lunar y golpea: la hoja lanza ondas que congelan. Mientras el enemigo está "
        "congelado recibe más daño, así que aprovecha para atacar.",
        [("adulasmoonblade", "Tajo de luna que congela"), ("freezingmist", "Niebla que congela poco a poco")]),
    "podredumbre": montada(
        "Bandido", (50, 22, 22, 10, 40, 9, 23, 53),
        ("antspurrapier", "Trae la putrefacción de serie. Ponle afinidad venenosa para sumar veneno"),
        ("dragoncommunionseal", "Para lanzar los alientos"),
        "mushroomcrown mushroombody mushroomarms mushroomlegs",
        [("kindredofrotsexultation", "Más daño cuando hay veneno o putrefacción"), ROTA,
         ("roarmedallion", "Alientos más fuertes"), TORTUGA],
        [("thornycrackedtear", "Los golpes seguidos suben el ataque"), OPALINA],
        "Pincha hasta que salga la putrefacción y aléjate: ella sola le va quitando vida. "
        "Con los enemigos grandes, el Aliento podrido la llena de golpe.",
        [("rottenbreath", "Aliento de dragón que pudre"), ("ekzykessdecay", "Un aliento aún más fuerte")]),
    "veneno": montada(
        "Samurái", (55, 20, 25, 12, 40, 9, 12, 56),
        ("uchigatana", "Con la ceniza de guerra Vuelo de polilla venenosa, que la suelta la Caballería "
                       "nocturna de Caelid de noche, al noreste de la Catedral de la Comunión Dragontina"),
        ("fingerseal", "Para lanzar la niebla"),
        "mushroomcrown blackknifearmor blackknifegauntlets blackknifegreaves",
        [("kindredofrotsexultation", "Más daño cuando hay veneno o putrefacción"), ROTA, ALEXANDER, TORTUGA],
        [("thornycrackedtear", "Los golpes seguidos suben el ataque"), OPALINA],
        "Envenena con la katana o con la niebla. Cuando el enemigo esté envenenado, usa Vuelo de polilla "
        "venenosa y remata con el segundo golpe: ahí está el daño grande.",
        [("poisonmist", "Nube que envenena")]),
    "locura": montada(
        "Profeta", (50, 25, 28, 16, 40, 7, 53, 10),
        ("vykeswarspear", "Acumula locura con cada golpe"),
        ("erdtreeseal", "Para lanzar los encantamientos"),
        "confessorhood confessorarmor confessorgloves confessorboots",
        [("firescorpioncharm", "La llama frenética hace daño de fuego"), ("flockscanvastalisman",
         "Encantamientos más potentes"), ALEXANDER, ("godfreyicon", "Más daño si mantienes el botón al lanzar")],
        [("flameshroudingcrackedtear", "Más daño de fuego durante un rato"), OPALINA],
        "Contra monstruos y jefes la locura no hace nada: aquí pega el fuego de la lanza y de la llama "
        "frenética. Lanza de lejos y usa Embestida de la llama frenética de cerca.",
        [("theflameoffrenzy", "Chorro de llama frenética"), ("frenziedburst", "Rayo que llega muy lejos"),
         ("howlofshabriri", "Grito que sube el ataque")]),
    "sueno": montada(
        "Preso", (55, 22, 25, 20, 50, 42, 6, 9),
        ("swordofsttrina", "Duerme a los enemigos, y su habilidad es Neblina de sueño"),
        ("greatturtleshell", "Escudo para cubrirte"),
        "blackknifehood blackknifearmor blackknifegauntlets blackknifegreaves",
        [("daggertalisman", "Más daño al golpe crítico contra un dormido"), ALEXANDER, ROTA, TORTUGA],
        [("thornycrackedtear", "Los golpes seguidos suben el ataque"), OPALINA],
        "Usa Neblina de sueño y, cuando el enemigo caiga dormido, acércate y dale el golpe crítico. "
        "Muchos jefes no se duermen: con ellos golpea normal y cúbrete."),
    "muerte": montada(
        "Confesor", (50, 30, 25, 12, 42, 9, 52, 9),
        ("eclipseshotel", "Su habilidad (Llamarada mortal) añade la plaga de muerte"),
        ("erdtreeseal", "Para lanzar los encantamientos"),
        "twinnedhelm twinnedarmor twinnedgauntlets twinnedgreaves",
        [("sacredscorpioncharm", "Más daño sagrado, pero recibes algo más de daño"), ("flockscanvastalisman",
         "Encantamientos más potentes"), ALEXANDER, TORTUGA],
        [("holyshroudingcrackedtear", "Más daño sagrado durante un rato"), OPALINA],
        "La muerte instantánea solo funciona contra otros jugadores. Contra los enemigos del juego, "
        "usa el shotel y el Rayo letal como armas de daño normal.",
        [("deathlightning", "Rayo que además acumula muerte"), ("goldenvow", "Sube el ataque y la defensa")]),
    "fuego": montada(
        "Confesor", (55, 20, 30, 25, 15, 9, 66, 9),
        ("blasphemousblade", "Su habilidad (Llamas del megalómano) quema y te cura"),
        ("erdtreeseal", "Para lanzar los encantamientos"),
        "firemonkhood firemonkarmor firemonkgauntlets firemonkgreaves",
        [ALEXANDER, ("firescorpioncharm", "Más daño de fuego, pero recibes algo más de daño"),
         ("erdtreesfavor2", "Más vida, resistencia y carga"), TORTUGA],
        [("flameshroudingcrackedtear", "Más daño de fuego durante un rato"), OPALINA],
        "Lanza Llama, dame fuerza y Juramento dorado antes de pelear. Después usa Llamas del megalómano: "
        "pega de lejos y te devuelve vida. Es de las más fáciles y fuertes del juego.",
        [("flamegrantmestrength", "Sube el ataque físico y de fuego"), ("goldenvow", "Sube el ataque y la defensa")]),
    "rayo": montada(
        "Guerrero", (50, 22, 25, 20, 46, 10, 47, 9),
        ("boltofgransax", "Lanza un rayo enorme con su habilidad. Hay que cogerla antes de quemar el Árbol Áureo"),
        ("gravelstoneseal", "Refuerza los encantamientos del dragón antiguo"),
        "knighthelm knightarmor knightgauntlets knightgreaves",
        [("lightningscorpioncharm", "Más daño de rayo, pero recibes algo más de daño"), ("flockscanvastalisman",
         "Encantamientos más potentes"), ("godfreyicon", "Más daño si mantienes el botón al lanzar"), ALEXANDER],
        [("lightningshroudingcrackedtear", "Más daño de rayo durante un rato"), OPALINA],
        "De lejos, lanza la habilidad de la lanza y los rayos. De cerca, pincha. Los enemigos mojados "
        "reciben todavía más daño de rayo.",
        [("ancientdragonslightningstrike", "Rayos alrededor de ti"), ("lansseaxsglaive", "Tajo de rayo largo"),
         ("goldenvow", "Sube el ataque y la defensa")]),
    "magia": montada(
        "Astrólogo", (50, 35, 22, 12, 18, 76, 7, 9),
        ("moonveil", "Su habilidad (Luz lunar transitoria) es rápida y muy fuerte"),
        ("carianregalscepter", "Para lanzar las hechicerías"),
        "azursglintstonecrown azursglintstonerobe azursmanchettes carianknightgreaves",
        [("gravenmasstalisman", "Hechizos mucho más potentes"), ("gravenschooltalisman",
         "Hechizos más potentes"), ("magicscorpioncharm", "Más daño mágico, pero recibes algo más de daño"),
         ("radagonicon", "Lanzas los hechizos más deprisa")],
        [("ceruleanhiddentear", "Diez segundos sin gastar PC"),
         ("magicshroudingcrackedtear", "Más daño mágico durante un rato")],
        "Contra un jefe: pon Terra Magica en el suelo, bebe el vial y suelta Cometa Azur desde dentro. "
        "Si se acerca, usa la katana.",
        [("cometazur", "El rayo que derrite jefes"), ("terramagica", "Círculo que sube la magia"),
         ("rocksling", "Tres rocas que derriban"), ("nightcomet", "Cometa difícil de esquivar")]),
}


def comprobar(lista, por_ficha):
    """Nivel, atributos de partida, requisitos, peso y talismanes de cada build recomendada."""
    errores = []
    for b in lista:
        m, quien = b["montada"], b["id"]
        at = dict(zip(ORDEN, m["atributos"]))
        if sum(m["atributos"]) - 79 != NIVEL:
            errores.append(f"{quien}: nivel {sum(m['atributos']) - 79}")
        errores += [f"{quien}: {k} por debajo del origen" for k, v in zip(ORDEN, ORIGENES[m["clase"]]) if at[k] < v]
        manos = [("armas", x[0]) for x in (m["derecha"], m["izquierda"]) if x]
        piezas = ([("armaduras", i) for i in m["armadura"]] + [("talismanes", t[0]) for t in m["talismanes"]])
        todo = manos + piezas + [("hechizos", h[0]) for h in m["hechizos"]] + [("lagrimas", t[0]) for t in m["lagrimas"]]
        faltan = [f"{quien}: {s}/{i} no existe o es del DLC" for s, i in todo
                  if i not in por_ficha[s] or por_ficha[s][i].get("dlc")]
        if faltan:
            errores += faltan
            continue
        for s, i in todo:
            for k, v in (por_ficha[s][i].get("r") or {}).items():
                if at[k] < v:
                    errores.append(f"{quien}: {i} pide {k} {v}")
        huecos = [por_ficha["armaduras"][i]["c"] for i in m["armadura"]]
        if huecos != ["Cabeza", "Pecho", "Brazos", "Piernas"]:
            errores.append(f"{quien}: armadura {huecos}")
        talismanes = {t[0] for t in m["talismanes"]}
        if len(talismanes) != 4 or any(len(par & talismanes) > 1 for par in INCOMPATIBLES):
            errores.append(f"{quien}: talismanes")
        peso = sum(por_ficha[s][i].get("peso", 0) for s, i in manos + piezas)
        maximo = CARGA[at["agu"]]
        for t in talismanes:
            maximo *= SUBE_CARGA.get(t, 1)
        print(f"{b['n']}: peso {peso:.1f} de {maximo:.1f} ({100 * peso / maximo:.0f} %)")
        if peso >= 0.7 * maximo:
            errores.append(f"{quien}: pesa demasiado")
    if errores:
        raise SystemExit("\n".join(errores))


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

    for b in lista:
        b["montada"] = MONTADAS[b["id"]]
    comprobar(lista, {s: {f["id"]: f for f in fichas(s)} for s in por_seccion})

    guardar(DATOS / "builds.json", {"v": 1, "builds": lista, "afinables": afinables(), "afiladores": afiladores()})
    for b in lista:
        print(f"{b['n']}: " + ", ".join(f"{len(b.get(s, {}))} {s}" for s in por_seccion))


if __name__ == "__main__":
    main()
