"""Teste avulso: posição no mapa (OpenStreetMap/Nominatim) de lojas sem coordenadas.

Uma consulta por segundo, como pede a política de uso do Nominatim.
Uso: python -m coleta.testar_redes saida.md
"""
import json
import sys
import time
import urllib.parse
import urllib.request

ENDERECOS = [
    "Avenida Dona Renata, 1075, Araras, SP",
    "Avenida Augusta Viola da Costa, 1712, Araras, SP",
    "Avenida Dona Renata, 3605, Araras, SP",
    "Avenida Júlio Victorello, 515, Araras, SP",
    "Rua das Esmeraldas, 18, Araras, SP",
    "Avenida Presidente Castello Branco, 190, Araras, SP",
    "Avenida Mirandópolis, 860, Campinas, SP",
    "Avenida Baden Powell, 2026, Campinas, SP",
    "Rua Benedito Alves Aranha, 130, Campinas, SP",
    "Avenida John Boyd Dunlop, 8930, Campinas, SP",
    "Avenida Independência, 2822, Valinhos, SP",
]


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    out = ["# Posição das lojas (Nominatim)", ""]
    for e in ENDERECOS:
        url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
            {"q": e, "format": "json", "limit": 1, "countrycodes": "br", "addressdetails": 1})
        req = urllib.request.Request(url, headers={"User-Agent": "CoteiApp/0.1 (teste de lojas)"})
        try:
            d = json.loads(urllib.request.urlopen(req, timeout=30).read())
            if d:
                a = d[0].get("address", {})
                out.append(f"- {e} | {d[0]['lat']}, {d[0]['lon']} | tipo={d[0].get('type')} | "
                           f"CEP {a.get('postcode')} | bairro {a.get('suburb') or a.get('neighbourhood')} | {d[0]['display_name'][:120]}")
            else:
                out.append(f"- {e} | não achou")
        except Exception as ex:  # noqa: BLE001
            out.append(f"- {e} | erro {ex}")
        time.sleep(1.5)
    texto = "\n".join(out)
    print(texto)
    if argv:
        open(argv[0], "w", encoding="utf-8").write(texto)


if __name__ == "__main__":
    main()
