#!/usr/bin/env python3
"""Genera (en modelo/datos/) armaduras.json, hechizos.json y talismanes.json.

- Cifras, iconos y textos en inglés: https://eldenring.wiki.gg (CC BY-SA 4.0)
- Cifras del juego base: parámetros del juego 1.10 recopilados en https://github.com/EldenRingDatabase/erdb.
  Mandan sobre la wiki (muchas fichas conservan valores antiguos), salvo que la wiki registre un parche posterior.
- Nombres y textos oficiales en español (solo juego base): https://github.com/elden-ring-data/msg

El efecto de las armaduras está en efectos-armaduras.json: son las frases de su descripción que
lo dicen. La línea corta que trae el juego para cada armadura no es su efecto (a veces es de otra).

Uso:  python3 herramientas/generar-resto.py
"""
import json, pathlib
from comun import (DATOS, marcar, bajar, cambiado_despues, cargar_textos, clave, contenidos, dato, descripcion, guardar, imagen_de,
                   identificadores, limpiar, miniaturas, numero, paginas_con, parametros, sin_enlaces, sin_sufijo)

textos = cargar_textos()
EFECTOS = json.loads(pathlib.Path(__file__).with_name("efectos-armaduras.json").read_text(encoding="utf-8"))


def ficha_comun(titulo, pagina, ids, tablas):
    nombre_tabla, info_tabla, texto_tabla = tablas
    nombre = sin_sufijo(titulo)
    ficha = {"id": clave(titulo), "n": nombre}
    es = textos["spaes"]
    i = ids.get(clave(nombre))
    if i and es[nombre_tabla].get(i):
        ficha.update(n=es[nombre_tabla][i].strip(), en=nombre)
    elif "Shadow of the Erdtree" in pagina or "{{SotE}}" in pagina:
        ficha["dlc"] = 1

    texto = i and es[texto_tabla].get(i)
    if texto:
        ficha.update(txt=texto.strip(), es=1)
    elif texto := descripcion(pagina):
        ficha["txt"] = texto

    efecto = i and es[info_tabla].get(i)
    if efecto:
        ficha.update(ef=efecto.strip(), efes=1)
    elif efecto := limpiar(dato(sin_enlaces(pagina), "item_effect") or ""):
        ficha["ef"] = efecto
    return ficha


def cifras(pagina, campos):
    return {corto: v for corto, largo in campos if (v := numero(dato(pagina, largo))) is not None}


PROTECTORES = parametros("EquipParamProtector")
MAGIAS = parametros("Magic")
ACCESORIOS = parametros("EquipParamAccessory")


def fila_del_juego(tabla, seccion, titulo):
    return tabla.get(IDS[seccion].get(clave(sin_sufijo(titulo))))


def corregir(ficha, valores, pagina):
    """Pone las cifras del juego. Si la wiki registra un cambio posterior, solo rellena los huecos."""
    for campo, valor in valores.items():
        if not cambiado_despues(pagina) or ficha.get(campo) in (None, {}):
            ficha[campo] = valor


RANURAS = {"Head": "Cabeza", "Chest": "Pecho", "Arms": "Brazos", "Legs": "Piernas"}


def poner_efecto(ficha):
    ficha.pop("ef", None)
    ficha.pop("efes", None)
    if efecto := EFECTOS.get(ficha["id"]):
        ficha["ef"] = efecto
        if not ficha.get("dlc"):
            ficha["efes"] = 1


# Iconos que la página de la wiki declara mal
ICONOS = {"ceruleanambermedallion3": "File:ER Icon Talisman Cerulean Amber Medallion +3.png",
          "pearldraketalisman1": "File:ER Icon Talisman Pearldrake Talisman +1.png"}


def armadura(titulo, pagina):
    ficha = ficha_comun(titulo, pagina, IDS["armaduras"], ("ProtectorName", "ProtectorInfo", "ProtectorCaption"))
    poner_efecto(ficha)
    ficha["c"] = RANURAS[dato(pagina, "type")]
    ficha.update(cifras(pagina, (("peso", "weight"), ("eq", "poise"))))
    ficha["neg"] = cifras(pagina, (("fis", "physical"), ("gol", "vs_strike"), ("cor", "vs_slash"),
                                   ("per", "vs_pierce"), ("mag", "magic"), ("fue", "fire"),
                                   ("ray", "lightning"), ("sag", "holy")))
    ficha["res"] = cifras(pagina, (("inm", "immunity"), ("rob", "robustness"), ("con", "focus"), ("vit", "vitality")))

    if fila := fila_del_juego(PROTECTORES, "armaduras", titulo):
        corregir(ficha, {"peso": numero(fila["weight"]),
                         "eq": round(float(fila["toughnessCorrectRate"]) * 1000)}, pagina)
        neg = {corto: numero(round((1 - float(fila[columna + "DamageCutRate"])) * 100, 1))
               for corto, columna in (("fis", "neutral"), ("gol", "blow"), ("cor", "slash"), ("per", "thrust"),
                                      ("mag", "magic"), ("fue", "fire"), ("ray", "thunder"), ("sag", "dark"))}
        # Las penalizaciones (cifras negativas) las añade un efecto aparte que no está en esta tabla
        corregir(ficha["neg"], {k: v for k, v in neg.items() if ficha["neg"].get(k, 0) >= 0}, pagina)
        corregir(ficha["res"], {corto: int(fila[columna]) for corto, columna in
                                (("inm", "resistPoison"), ("rob", "resistBlood"),
                                 ("con", "resistSleep"), ("vit", "resistCurse"))}, pagina)
    return ficha


def hechizo(titulo, pagina):
    ficha = ficha_comun(titulo, pagina, IDS["hechizos"], ("GoodsName", "GoodsInfo", "GoodsCaption"))
    ficha["c"] = "Hechicería" if dato(pagina, "type") == "Sorcery" else "Encantamiento"
    ficha.update(cifras(pagina, (("pc", "fp_cost"), ("ag", "stamina_cost"), ("ran", "slots_used"))))
    # Algunos hechizos tienen dos costes (normal y cargado o mantenido): se guarda el texto
    for corto, largo in (("pc", "fp_cost"), ("ag", "stamina_cost")):
        if corto not in ficha and (v := limpiar(dato(pagina, largo) or "")):
            ficha[corto] = v
    ficha["r"] = {k: v for k, v in cifras(pagina, (("int", "int_req"), ("fai", "fai_req"), ("arc", "arc_req"))).items() if v}

    if fila := fila_del_juego(MAGIAS, "hechizos", titulo):
        requisitos = (("int", "requirementIntellect"), ("fai", "requirementFaith"), ("arc", "requirementLuck"))
        corregir(ficha, {"pc": int(fila["mp"]), "ag": int(fila["stamina"]), "ran": int(fila["slotLength"]),
                         "r": {k: int(fila[c]) for k, c in requisitos if int(fila[c])}}, pagina)
    return ficha


def talisman(titulo, pagina):
    ficha = ficha_comun(titulo, pagina, IDS["talismanes"], ("AccessoryName", "AccessoryInfo", "AccessoryCaption"))
    ficha.update(cifras(pagina, (("peso", "weight"),)))
    if fila := fila_del_juego(ACCESORIOS, "talismanes", titulo):
        corregir(ficha, {"peso": numero(fila["weight"])}, pagina)
    return ficha


IDS = {s: identificadores(textos, t) for s, t in
       (("armaduras", "ProtectorName"), ("hechizos", "GoodsName"), ("talismanes", "AccessoryName"))}

armaduras = contenidos(paginas_con("Template:Infobox Armor"))
objetos = contenidos(paginas_con("Template:Infobox Item"))

SECCIONES = {
    "armaduras": (armadura, {t: p for t, p in armaduras.items() if dato(p, "type") in RANURAS}),
    "hechizos": (hechizo, {t: p for t, p in objetos.items() if dato(p, "type") in ("Sorcery", "Incantation")}),
    "talismanes": (talisman, {t: p for t, p in objetos.items() if dato(p, "type") == "Talisman" and "Template" not in t}),
}

for seccion, (crear, paginas) in SECCIONES.items():
    fichas = {t: crear(t, p) for t, p in paginas.items()}
    for ficha in fichas.values():
        marcar(ficha)
        if ficha["id"] == "cruciblehammerhelm":
            poner_efecto(ficha)
    # Si la ficha no declara imagen, se prueba con el nombre habitual de los iconos
    tipo_icono = {"armaduras": "Armor", "hechizos": "Spell", "talismanes": "Talisman"}[seccion]
    ficheros = {t: imagen_de(p) or f"File:ER Icon {tipo_icono} {sin_sufijo(t)}.png" for t, p in paginas.items()}
    ficheros.update({t: ICONOS[f["id"]] for t, f in fichas.items() if f["id"] in ICONOS})
    urls = miniaturas(ficheros.values())
    for titulo, ficha in fichas.items():
        if url := urls.get(ficheros[titulo]):
            ficha["img"] = url
    lista = sorted(fichas.values(), key=lambda a: clave(a["n"]))
    guardar(DATOS / f"{seccion}.json", {"v": 1, "fichas": lista})

    print(f"{seccion}: {len(lista)} ({sum('dlc' in a for a in lista)} del DLC)")
    for campo, etiqueta in (("img", "imagen"), ("txt", "descripción"), ("en", "nombre en español")):
        faltan = [a.get("en", a["n"]) for a in lista if campo not in a]
        print(f"   sin {etiqueta}: {len(faltan)}", faltan[:10])
    print("   sin español y sin DLC:", [a["n"] for a in lista if "en" not in a and "dlc" not in a])
