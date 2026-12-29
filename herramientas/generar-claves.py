#!/usr/bin/env python3
"""Genera modelo/datos/claves.json: los objetos clave (medallones, llaves, misiones, esferas de vendedores...).

- Nombres y textos oficiales en español (juego base): https://github.com/elden-ring-data/msg
- Iconos y el DLC (en inglés): https://eldenring.wiki.gg (CC BY-SA 4.0)

Qué entra en cada grupo está escrito aquí a mano, con el título de su página en la wiki.

Uso:  python3 herramientas/generar-claves.py   (después, generar-lugares.py)
"""
import re

from comun import (DATOS, cargar_textos, clave, contenidos, dato, descripcion, guardar, imagen_de, limpiar, miniaturas,
                   parametros)


def numerados(nombre, *numeros):
    return [f"{nombre} {n}" for n in numeros]


GRUPOS = {
    "Medallones": [
        "Dectus Medallion (Left)", "Dectus Medallion (Right)", "Rold Medallion",
        "Haligtree Secret Medallion (Left)", "Haligtree Secret Medallion (Right)",
    ],
    "Llaves": [
        "Stonesword Key", "Imbued Sword Key", "Rusty Key", "Academy Glintstone Key", "Drawing-Room Key",
        "Sewer-Gaol Key", "Discarded Palace Key", "Sellian Sealbreaker",
        # DLC
        "Gaol Upper Level Key", "Gaol Lower Level Key", "Prayer Room Key", "Storeroom Key", "Well Depths Key",
        "Keep Wall Key",
    ],
    "Misiones": [
        "Miniature Ranni", "Carian Inverted Statue", "Fingerslayer Blade", "Cursemark of Death", "Dark Moon Ring",
        "Sellen's Primal Glintstone", "Seluvis's Introduction", "Seluvis's Potion", "Amber Draught",
        "Amber Starlight", "Irina's Letter", "Rya's Necklace", "Volcano Manor Invitation", "Letter to Patches",
        "Red Letter", "Unalloyed Gold Needle", "Valkyrie's Prosthesis", "Black Knifeprint", "Weathered Dagger",
        "Beast Eye", "Deathroot", "Shabriri Grape", "Fingerprint Grape", "Tonic of Forgetfulness",
        "Serpent's Amnion", "Dancer's Castanets", "Chrysalids' Memento", "Alexander's Innards",
        "Lord of Blood's Favor", "Larval Tear", "Celestial Dew", "Seedbed Curse", "The Stormhawk King",
        # DLC
        "Hole-Laden Necklace", "Letter for Freyja", "Black Syrup", "Messmer's Kindling", "Monk's Missive",
        "Heart of Bayle", "Igon's Furled Finger", "Secret Rite Scroll",
    ],
    "Vendedores": [
        "Kalé's Bell Bearing", *numerados("Nomadic Merchant's Bell Bearing", *range(1, 11)),
        *numerados("Isolated Merchant's Bell Bearing", 1, 2, 3), *numerados("Hermit Merchant's Bell Bearing", 1, 2, 3),
        "Abandoned Merchant's Bell Bearing", "Imprisoned Merchant's Bell Bearing",
        *[f"{quien} Bell Bearing" for quien in (
            "Pidia's", "Seluvis's", "Patches'", "Sellen's", "D's", "Bernahl's", "Miriel's", "Gostoc's", "Thops's",
            "Iji's", "Rogier's", "Blackguard's", "Corhyn's", "Gowry's", "Bone Peddler's", "Meat Peddler's",
            "Medicine Peddler's", "Gravity Stone Peddler's",
            # DLC
            "Moore's", "Ymir's", "Herbalist's", "Greasemonger's", "Moldmonger's", "Igon's", "Spellmachinist's",
            "String-Seller's")],
        *numerados("Mushroom-Seller's Bell Bearing", 1, 2),
    ],
    "Forja": [
        *numerados("Smithing-Stone Miner's Bell Bearing", 1, 2, 3, 4),
        *numerados("Somberstone Miner's Bell Bearing", 1, 2, 3, 4, 5),
        *numerados("Glovewort Picker's Bell Bearing", 1, 2, 3),
        *numerados("Ghost-Glovewort Picker's Bell Bearing", 1, 2, 3),
    ],
    "Mejoras": [
        "Golden Seed", "Sacred Tear", "Memory Stone", "Talisman Pouch", "Dragon Heart", "Lost Ashes of War",
        # DLC
        "Scadutree Fragment", "Revered Spirit Ash",
    ],
    "Herramientas": [
        "Spectral Steed Whistle", "Spirit Calling Bell", "Lantern", "Crafting Kit", "Whetstone Knife",
        "Iron Whetblade", "Red-Hot Whetblade", "Sanctified Whetblade", "Glintstone Whetblade", "Black Whetblade",
        "Tailoring Tools", "Golden Tailoring Tools", "Sewing Needle", "Gold Sewing Needle", "Cracked Pot",
        "Ritual Pot", "Perfume Bottle", "Hefty Cracked Pot",
    ],
    "Runas": [
        *[f"{quien} Great Rune" for quien in ("Godrick's", "Radahn's", "Morgott's", "Rykard's", "Mohg's", "Malenia's")],
        "Great Rune of the Unborn", "Mending Rune of Perfect Order", "Mending Rune of the Death-Prince",
        "Mending Rune of the Fell Curse",
    ],
    "Libros": [
        "Conspectus Scroll", "Royal House Scroll", "Academy Scroll", "Fire Monks' Prayerbook", "Giant's Prayerbook",
        "Godskin Prayerbook", "Two Fingers' Prayerbook", "Assassin's Prayerbook", "Golden Order Principia",
        "Dragon Cult Prayerbook", "Ancient Dragon Prayerbook",
    ],
    "Recetas": [
        *numerados("Nomadic Warrior's Cookbook", *range(1, 25)), *numerados("Armorer's Cookbook", *range(1, 8)),
        *numerados("Glintstone Craftsman's Cookbook", *range(1, 9)), *numerados("Missionary's Cookbook", *range(1, 8)),
        *numerados("Perfumer's Cookbook", *range(1, 5)), *numerados("Ancient Dragon Apostle's Cookbook", *range(1, 5)),
        *numerados("Fevor's Cookbook", 1, 2, 3), *numerados("Frenzied's Cookbook", 1, 2),
        # DLC
        *numerados("Forager Brood Cookbook", *range(1, 8)), *numerados("Greater Potentate's Cookbook", *range(1, 15)),
        *numerados("Ancient Dragon Knight's Cookbook", 1, 2), *numerados("Antiquity Scholar's Cookbook", 1, 2),
        *numerados("Battlefield Priest's Cookbook", *range(1, 5)),
        # (los "Deserter's Cookbook" solo existieron en la prueba previa al lanzamiento)
        *numerados("Finger-Weaver's Cookbook", 1, 2), *numerados("Fire Knight's Cookbook", 1, 2),
        *numerados("Grave Keeper's Cookbook", 1, 2), *numerados("Igon's Cookbook", 1, 2),
        *numerados("Mad Craftsman's Cookbook", 1, 2, 3), *numerados("St. Trina Disciple's Cookbook", 1, 2, 3),
        "Loyal Knight's Cookbook", "Tibia's Cookbook",
    ],
    "Mapas": [f"Map {zona}" for zona in (
        "Limgrave, West", "Weeping Peninsula", "Limgrave, East", "Liurnia, East", "Liurnia, North", "Liurnia, West",
        "Altus Plateau", "Leyndell, Royal Capital", "Mt. Gelmir", "Caelid", "Dragonbarrow",
        "Mountaintops of the Giants, West", "Mountaintops of the Giants, East", "Ainsel River", "Lake of Rot",
        "Siofra River", "Mohgwyn Palace", "Deeproot Depths", "Consecrated Snowfield",
        # DLC
        "Gravesite Plain", "Scadu Altus", "Southern Shore", "Rauh Ruins", "Abyss")],
}


def oficiales(textos):
    """clave(nombre en inglés) -> identificador que sí tiene nombre en español (juego base)."""
    orden = parametros("EquipParamGoods")
    ids = {}
    for origen in ("nuevos", "engus"):
        for i, nombre in textos[origen]["GoodsName"].items():
            es = textos["spaes"]["GoodsName"].get(i)
            if not nombre or not es or "%null%" in (nombre, es) or nombre.startswith("[ERROR]"):
                continue
            # De algunos hay copias sin usar, que el juego manda al final (grupo 255)
            peso = orden.get(i, {}).get("sortGroupId") == "255"
            k = clave(nombre)
            if k not in ids or peso < ids[k][0]:
                ids[k] = (peso, i)
    return {k: i for k, (_, i) in ids.items()}


def texto_de(textos, tabla, i):
    valor = (textos["spaes"].get(tabla, {}).get(i) or "").strip()
    return "" if "%null%" in valor else re.sub(r"  +", " ", valor)


def sin_botones(texto):
    """Fuera las frases como "Examínala con <?keyicon@31?>": ese icono es un botón del mando."""
    return "\n".join(l for l in texto.split("\n") if "<?" not in l).strip()


def primera_imagen(pagina):
    """Las grandes runas muestran dos estados en pestañas: vale el primer icono de la lista."""
    m = re.search(r"^\s*(ER Icon[^|\n]+?\.png)", pagina, re.M)
    return "File:" + m[1].strip() if m else None


def main():
    textos = cargar_textos()
    ids = oficiales(textos)
    titulos = [t for lista in GRUPOS.values() for t in lista]
    assert len(titulos) == len(set(titulos)), "título repetido"
    paginas = contenidos(titulos)

    fichas, ficheros, faltan = [], {}, []
    for grupo, lista in GRUPOS.items():
        for titulo in lista:
            pagina = paginas.get(titulo)
            if pagina is None:
                faltan.append(titulo)
                continue
            ficha = {"id": clave(titulo), "n": titulo, "c": grupo}
            i = ids.get(clave(titulo))
            if i:
                # El juego mezcla "(1)" y "[1]": se unifica
                nombre = re.sub(r"\((\d+)\)$", r"[\1]", texto_de(textos, "GoodsName", i))
                ficha.update(n=nombre, en=titulo, es=1, efes=1, txt=texto_de(textos, "GoodsCaption", i),
                             ef=sin_botones(texto_de(textos, "GoodsInfo", i)))
            else:
                ficha.update(dlc=1, ef=limpiar(dato(pagina, "item_effect") or "").rstrip("."),
                             txt=descripcion(pagina) or "")
            ficheros[ficha["id"]] = imagen_de(pagina) or primera_imagen(pagina)
            fichas.append({k: v for k, v in ficha.items() if v != ""})

    urls = miniaturas([f for f in ficheros.values() if f])
    for ficha in fichas:
        if url := urls.get(ficheros[ficha["id"]]):
            ficha["img"] = url

    guardar(DATOS / "claves.json", {"v": 1, "fichas": fichas})
    print(f"objetos clave: {len(fichas)} ({sum('dlc' in f for f in fichas)} del DLC)")
    print("   sin página en la wiki:", faltan)
    for campo in ("img", "txt", "ef"):
        print(f"   sin {campo}:", [f["n"] for f in fichas if campo not in f])


if __name__ == "__main__":
    main()
