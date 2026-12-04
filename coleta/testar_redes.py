"""Teste avulso: lojas (pontos de retirada) do Savegnago e do Pague Menos perto das cidades do app.

Uso: python -m coleta.testar_redes saida.md
"""
import json
import sys
import time
import urllib.error

from .rede import Limitado, baixar

SITES = {"Pague Menos": "https://www.superpaguemenos.com.br", "Savegnago": "https://www.savegnago.com.br"}
PONTOS = {"Araras": "-47.384;-22.357", "Campinas": "-47.06;-22.90", "Valinhos": "-46.99;-22.97"}


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    out = ["# Lojas Savegnago e Pague Menos", ""]
    vistos = set()
    for nome, base in SITES.items():
        out.append(f"## {nome}")
        for cidade, geo in PONTOS.items():
            time.sleep(60)
            try:
                d = json.loads(baixar(f"{base}/api/checkout/pub/pickup-points?geoCoordinates={geo}", tentativas=2, espera_s=40))
            except (Limitado, urllib.error.HTTPError, urllib.error.URLError) as e:
                out.append(f"- perto de {cidade}: falhou ({e})")
                continue
            if nome == "Savegnago" and cidade != "Araras":
                continue
            out.append(f"- perto de {cidade}: {len(d.get('items', []))} pontos")
            for it in d.get("items", []):
                pp = it["pickupPoint"]
                if pp["id"] in vistos:
                    continue
                vistos.add(pp["id"])
                a = pp["address"]
                horas = [(h["DayOfWeek"], h["OpeningTime"][:5], h["ClosingTime"][:5]) for h in pp.get("businessHours", [])]
                out.append(f"  - {pp['friendlyName']} | {a['street']}, {a['number']} - {a['neighborhood']}, "
                           f"{a['city']}, {a['postalCode']} | {a['geoCoordinates']} | {horas}")
        out.append("")
    texto = "\n".join(out)
    print(texto)
    if argv:
        open(argv[0], "w", encoding="utf-8").write(texto)


if __name__ == "__main__":
    main()
