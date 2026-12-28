#!/usr/bin/env python3
"""Genera lagrimas.json: las lágrimas del vial de médika milagrosa.

- Nombres y textos oficiales en español (juego base): https://github.com/elden-ring-data/msg
- Iconos, duración, cifras y el DLC (en inglés): https://eldenring.wiki.gg (CC BY-SA 4.0)

Las cifras de cada lágrima están escritas aquí a mano a partir de su página de la wiki.

Uso:  python3 herramientas/generar-lagrimas.py   (después, generar-lugares.py)
"""
import pathlib
from comun import cargar_textos, clave, contenidos, dato, guardar, identificadores, imagen_de, miniaturas

RAIZ = pathlib.Path(__file__).resolve().parent.parent

# (página de la wiki, grupo, duración en segundos (0: al instante), cifra)
# De tres hay dos ejemplares en el juego, y se pueden mezclar juntos.
BASE = [
    ("Crimson Crystal Tear", "Vida y PC", 0, "Restaura el 50 % de los PS (el 100 % con las dos)"),
    ("Cerulean Crystal Tear", "Vida y PC", 0, "Restaura el 50 % de los PC (el 100 % con las dos)"),
    ("Crimsonburst Crystal Tear", "Vida y PC", 180, "Restaura 7 PS por segundo (1260 en total)"),
    ("Crimsonspill Crystal Tear", "Vida y PC", 180, "+10 % de PS máximos"),
    ("Crimson Bubbletear", "Vida y PC", 180, "Al bajar del 21 % de PS, restaura el 30 % (una sola vez)"),
    ("Crimsonwhorl Bubbletear", "Vida y PC", 15, "El daño que no es físico te cura un 5 % de los PS"),
    ("Cerulean Hidden Tear", "Vida y PC", 10, "Nada cuesta PC"),
    ("Strength-knot Crystal Tear", "Atributos", 180, "+10 de fuerza"),
    ("Dexterity-knot Crystal Tear", "Atributos", 180, "+10 de destreza"),
    ("Intelligence-knot Crystal Tear", "Atributos", 180, "+10 de inteligencia"),
    ("Faith-knot Crystal Tear", "Atributos", 180, "+10 de fe"),
    ("Greenspill Crystal Tear", "Atributos", 180, "+15 % de resistencia máxima"),
    ("Greenburst Crystal Tear", "Atributos", 180, "+15 de recuperación de resistencia por segundo"),
    ("Winged Crystal Tear", "Atributos", 180, "Multiplica la carga máxima de equipo (+450 %)"),
    ("Magic-Shrouding Cracked Tear", "Ataque", 180, "+20 % de daño mágico (12,5 % contra jugadores)"),
    ("Flame-Shrouding Cracked Tear", "Ataque", 180, "+20 % de daño de fuego (12,5 % contra jugadores)"),
    ("Lightning-Shrouding Cracked Tear", "Ataque", 180, "+20 % de daño de rayo (12,5 % contra jugadores)"),
    ("Holy-Shrouding Cracked Tear", "Ataque", 180, "+20 % de daño sagrado (12,5 % contra jugadores)"),
    ("Spiked Cracked Tear", "Ataque", 180, "+15 % de daño en los ataques fuertes cargados"),
    ("Thorny Cracked Tear", "Ataque", 180, "Los golpes seguidos suben el ataque: +9 %, +13 % y +20 %"),
    ("Stonebarb Cracked Tear", "Ataque", 30, "+30 % de daño al aplomo, la posición y la resistencia del enemigo"),
    ("Ruptured Crystal Tear", "Ataque", 0,
     "El brebaje explota: 800 de daño sagrado (1750 con las dos). A ti también te hiere"),
    ("Opaline Hardtear", "Defensa", 180, "+15 % de negación de todos los daños (10 % contra jugadores)"),
    ("Opaline Bubbletear", "Defensa", 180, "+90 % de negación de daños para el siguiente golpe"),
    ("Speckled Hardtear", "Defensa", 180, "Vacía los estados acumulados y da +90 a todas las resistencias"),
    ("Leaden Hardtear", "Defensa", 10, "Los golpes que no te derriban tampoco te interrumpen"),
    ("Windy Crystal Tear", "Defensa", 180, "Ruedas con más invulnerabilidad, pero con −15 % de negación de daños"),
    ("Purifying Crystal Tear", "Defensa", None, "Reduce muchísimo el rito de sangre de Mohg. Dura hasta que mueres"),
    ("Twiggy Cracked Tear", "Otras", 180, "No pierdes las runas al morir"),
]
DLC = [
    ("Crimsonburst Dried Tear", "Vida y PC", 180, "Restores 7 HP/s to allies within 7 meters"),
    ("Crimson-Sapping Cracked Tear", "Vida y PC", 45, "Restores 0.8% of maximum HP with every hit"),
    ("Cerulean-Sapping Cracked Tear", "Vida y PC", 45, "Restores 5 FP with every hit"),
    ("Viridian Hidden Tear", "Atributos", 15, "Actions cost no stamina"),
    ("Bloodsucking Cracked Tear", "Ataque", 180, "+20% damage (12.5% in PvP), but drains HP every second"),
    ("Glovewort Crystal Tear", "Ataque", 180, "+7.5% damage dealt by Spirit Ashes"),
    ("Oil-Soaked Tear", "Ataque", 30, "Coats you and nearby enemies with oil (−20% fire damage negation)"),
    ("Deflecting Hardtear", "Defensa", 300, "Well-timed blocks guard better and strengthen guard counters"),
]
DOS_EJEMPLARES = {"Crimson Crystal Tear", "Cerulean Crystal Tear", "Ruptured Crystal Tear"}


def main():
    textos = cargar_textos()
    es = textos["spaes"]
    ids = identificadores(textos, "GoodsName")
    paginas = contenidos([t for t, *_ in BASE + DLC])

    fichas, ficheros = [], {}
    titulos_vial = "Flask of Wondrous Physick"
    frasco = contenidos([titulos_vial])[titulos_vial]
    i = ids[clave(titulos_vial)]
    vial = {"id": clave(titulos_vial), "n": es["GoodsName"][i].strip(), "en": titulos_vial, "es": 1, "efes": 1,
            "txt": es["GoodsCaption"][i].strip(), "ef": es["GoodsInfo"][i].strip()}
    if url := miniaturas([imagen_de(frasco)]).get(imagen_de(frasco)):
        vial["img"] = url
    for titulo, grupo, segundos, cifra in BASE + DLC:
        pagina = paginas[titulo]
        ficha = {"id": clave(titulo), "n": titulo, "c": grupo, "cifra": cifra, "dur": segundos}
        i = ids.get(clave(titulo))
        if i and es["GoodsName"].get(i):
            ficha.update(n=es["GoodsName"][i].strip(), en=titulo, es=1, efes=1,
                         txt=es["GoodsCaption"][i].strip(), ef=es["GoodsInfo"][i].strip())
        else:
            ficha.update(dlc=1, ef=dato(pagina, "item_effect").rstrip("."))
        if titulo in DOS_EJEMPLARES:
            ficha["copias"] = 2
        ficheros[ficha["id"]] = imagen_de(pagina)
        fichas.append(ficha)

    urls = miniaturas(ficheros.values())
    for ficha in fichas:
        if url := urls.get(ficheros[ficha["id"]]):
            ficha["img"] = url

    guardar(RAIZ / "lagrimas.json", {"v": 1, "vial": vial, "fichas": fichas})
    print(f"lágrimas: {len(fichas)} ({sum('dlc' in f for f in fichas)} del DLC)")
    print("   sin imagen:", [f["n"] for f in fichas if "img" not in f])
    print("   sin español y sin DLC:", [f["n"] for f in fichas if "dlc" in f and f["id"] in {clave(t) for t, *_ in BASE}])


if __name__ == "__main__":
    main()
