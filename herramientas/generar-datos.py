#!/usr/bin/env python3
"""Genera datos.json juntando dos fuentes:

- Datos del juego (requisitos, daño, escalado, estados; incluye el DLC):
  https://github.com/ThomasJClark/elden-ring-weapon-calculator (MIT, (c) 2022 Tom Clark)
- Imagen, descripción, peso y crítico: https://eldenring.fanapis.com (solo juego base)

Uso:  python3 herramientas/generar-datos.py
"""
import json, re, unicodedata, urllib.request

API = "https://eldenring.fanapis.com/api/weapons?limit=100&page="
JUEGO = ("https://raw.githubusercontent.com/ThomasJClark/elden-ring-weapon-calculator/"
         "master/public/regulation-vanilla-v1.17.js")

CATEGORIAS = {
    1: "Daga", 3: "Espada recta", 5: "Espadón", 7: "Espada colosal", 9: "Espada curva",
    11: "Espadón curvo", 13: "Katana", 14: "Espada doble", 15: "Estoque", 16: "Estoque pesado",
    17: "Hacha", 19: "Gran hacha", 21: "Martillo", 23: "Gran martillo", 24: "Mangual",
    25: "Lanza", 28: "Gran lanza", 29: "Alabarda", 31: "Guadaña", 35: "Puños", 37: "Garras",
    39: "Látigo", 41: "Arma colosal", 50: "Arco ligero", 51: "Arco", 53: "Gran arco",
    55: "Ballesta", 56: "Balista", 57: "Báculo", 61: "Sello sagrado", 87: "Antorcha",
    88: "Cuerpo a cuerpo", 89: "Frasco de perfume", 91: "Hoja arrojadiza",
    92: "Hoja de revés", 93: "Espadón ligero", 94: "Gran katana", 95: "Garra de bestia",
}


def bajar(url):
    peticion = urllib.request.Request(url, headers={"User-Agent": "Claymore"})
    with urllib.request.urlopen(peticion, timeout=60) as respuesta:
        return json.load(respuesta)


def clave(texto):
    sin_tildes = unicodedata.normalize("NFD", texto.lower())
    return re.sub(r"[^a-z]", "", sin_tildes)


api, pagina = {}, 0
while True:
    lote = bajar(API + str(pagina))["data"]
    if not lote:
        break
    for arma in lote:
        api.setdefault(clave(arma["name"]), arma)
    pagina += 1

juego = bajar(JUEGO)
niveles_escalado = juego["scalingTiers"]


def letra(valor):
    return next((l for minimo, l in niveles_escalado if valor >= minimo), "-")


def a_nivel(arma, nivel):
    """Daño, estados y escalado del arma con la mejora indicada."""
    mejora = juego["reinforceTypes"][str(arma["reinforceTypeId"])][nivel]
    dano = {str(t): int(v * mejora["attack"].get(str(t), 0)) for t, v in arma["attack"] if t <= 4}
    desfases = [mejora.get(f"statusSpEffectId{i}", 0) for i in (1, 2, 3)]
    estados = {}
    for i, efecto in enumerate(arma.get("statusSpEffectParamIds", [])):
        if efecto:
            estados.update(juego["statusSpEffectParams"].get(str(efecto + desfases[i]), {}))
    escalado = {a: letra(v * mejora["attributeScaling"][a]) for a, v in arma["attributeScaling"]}
    return {"d": dano, "e": estados, "s": escalado}


armas = {}
for arma in juego["weapons"]:
    nombre, tipo = arma["weaponName"], arma["weaponType"]
    # Solo la versión normal de cada arma (sin afinidades), sin escudos ni "Unarmed"
    if arma["name"] != nombre or tipo not in CATEGORIAS or nombre == "Unarmed":
        continue
    extra = api.get(clave(nombre))
    maximo = len(juego["reinforceTypes"][str(arma["reinforceTypeId"])]) - 1
    ficha = {
        "n": nombre,
        "c": CATEGORIAS[tipo],
        "r": arma["requirements"],
        "max": maximo,
        "base": a_nivel(arma, 0),
        "tope": a_nivel(arma, maximo),
    }
    if arma.get("dlc"):
        ficha["dlc"] = 1
    if extra:
        critico = next((a["amount"] for a in extra["attack"] if a["name"] == "Crit"), None)
        ficha.update(img=extra["image"].rsplit("/", 1)[-1], txt=extra["description"],
                     peso=extra["weight"], crit=critico)
    armas[clave(nombre)] = ficha

lista = sorted(armas.values(), key=lambda a: a["n"].lower())
with open("datos.json", "w", encoding="utf-8") as f:
    json.dump({"v": 1, "armas": lista}, f, ensure_ascii=False, separators=(",", ":"))

print(f"{len(lista)} armas, {sum('img' in a for a in lista)} con imagen, "
      f"{sum('dlc' in a for a in lista)} del DLC")
print("Sin imagen (juego base):", [a["n"] for a in lista if "img" not in a and "dlc" not in a])
print("En la API pero sin datos del juego:", [a["name"] for k, a in api.items() if k not in armas])
