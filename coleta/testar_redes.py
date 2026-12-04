"""Teste rápido: Savegnago, Pague Menos, Delta e Cubatão mostram preços de graça no site?

Para cada site: lê o robots.txt, vê se a loja é VTEX, tenta a busca pública por "arroz"
(com a região do CEP do centro de Campinas) e anota o que voltou. Só pedidos GET,
poucos e com pausa. Se o site recusar (403/429), anota e segue, sem insistir.

Uso: python -m coleta.testar_redes saida.md
"""
import json
import re
import sys
import time
import urllib.error
import urllib.parse

from .rede import Limitado, baixar

CEP = "13010000"
SITES = {
    "Savegnago": "https://www.savegnago.com.br",
    "Savegnago Online": "https://www.savegnagoonline.com.br",
    "Pague Menos": "https://www.superpaguemenos.com.br",
    "Delta": "https://www.deltasupermercados.com.br",
    "Delta (2)": "https://www.supermercadosdelta.com.br",
    "Cubatão": "https://www.supermercadocubatao.com.br",
    "Cubatão (2)": "https://www.supercubatao.com.br",
}


def pegar(url: str) -> tuple[str, bytes]:
    try:
        return "200", baixar(url, tentativas=1)
    except Limitado:
        return "429", b""
    except urllib.error.HTTPError as e:
        return str(e.code), b""
    except Exception as e:  # noqa: BLE001
        return f"erro: {type(e).__name__}", b""
    finally:
        time.sleep(3)


def amostra(produtos: list) -> list[str]:
    linhas = []
    for p in produtos[:5]:
        try:
            oferta = p["items"][0]["sellers"][0]["commertialOffer"]
            linhas.append(f"{p['productName']} = R$ {oferta.get('Price')} (EAN {p['items'][0].get('ean')})")
        except (KeyError, IndexError, TypeError):
            linhas.append(json.dumps(p, ensure_ascii=False)[:200])
    return linhas


def testar(nome: str, base: str) -> list[str]:
    out = [f"## {nome} ({base})"]
    st, robots = pegar(f"{base}/robots.txt")
    proibidos = [l.strip() for l in robots.decode("utf-8", "replace").splitlines()
                 if l.lower().startswith("disallow") and ("api" in l.lower() or l.strip().endswith(": /"))]
    out.append(f"- robots.txt: {st}; regras sobre /api ou tudo: {proibidos[:10] or 'nenhuma'}")

    st, home = pegar(base + "/")
    texto = home.decode("utf-8", "replace")
    vtex = "vtex" in texto.lower()
    apis = sorted(set(re.findall(r"https://[a-z0-9.-]*(?:api|gpa)[a-z0-9.-]*\.[a-z]{2,}", texto)))[:15]
    out.append(f"- página inicial: {st}; parece VTEX: {vtex}; endereços de API citados: {apis or 'nenhum'}")

    st, reg = pegar(f"{base}/api/checkout/pub/regions?country=BRA&postalCode={CEP}")
    regiao = None
    if reg:
        try:
            d = json.loads(reg)
            regiao = d[0]["id"] if d else None
            out.append(f"- região do CEP {CEP}: {st}; vendedores: {[s.get('name') for s in (d[0]['sellers'] if d else [])][:10]}")
        except (ValueError, KeyError, IndexError):
            out.append(f"- região do CEP: {st}, resposta não é VTEX")
    else:
        out.append(f"- região do CEP: {st}")

    q = {"query": "arroz", "count": 10, "page": 1, "locale": "pt-BR"}
    if regiao:
        q["regionId"] = regiao
    st, busca = pegar(f"{base}/api/io/_v/api/intelligent-search/product_search/?{urllib.parse.urlencode(q)}")
    prods = []
    if busca:
        try:
            prods = json.loads(busca).get("products", [])
        except ValueError:
            pass
    out.append(f"- busca inteligente 'arroz': {st}, {len(prods)} produtos")
    out += [f"  - {l}" for l in amostra(prods)]

    if not prods:
        q2 = {"ft": "arroz", "_from": 0, "_to": 9}
        if regiao:
            q2["regionId"] = regiao
        st, busca = pegar(f"{base}/api/catalog_system/pub/products/search?{urllib.parse.urlencode(q2)}")
        try:
            prods = json.loads(busca) if busca else []
        except ValueError:
            prods = []
        out.append(f"- busca catálogo 'arroz': {st}, {len(prods)} produtos")
        out += [f"  - {l}" for l in amostra(prods)]
    return out


def lojas_sams() -> list[str]:
    out = ["## Lojas Sam's Club perto (pontos de retirada do site)"]
    for nome, geo in [("Campinas", "-47.06;-22.90"), ("Indaiatuba", "-47.22;-23.09")]:
        st, r = pegar(f"https://www.samsclub.com.br/api/checkout/pub/pickup-points?geoCoordinates={geo}")
        out.append(f"- perto de {nome}: {st}")
        time.sleep(20)
        try:
            for it in json.loads(r).get("items", []) if r else []:
                pp = it["pickupPoint"]
                a = pp["address"]
                horas = [(h["DayOfWeek"], h["OpeningTime"][:5], h["ClosingTime"][:5]) for h in pp.get("businessHours", [])]
                out.append(f"  - {pp['friendlyName']} | {a['street']}, {a['number']} - {a['neighborhood']}, "
                           f"{a['city']}, {a['postalCode']} | {a['geoCoordinates']} | {horas}")
        except (ValueError, KeyError):
            out.append("  - resposta inesperada")
    return out


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    linhas = ["# Teste de preços grátis nos sites", ""]
    for nome, base in SITES.items():
        linhas += testar(nome, base) + [""]
    texto = "\n".join(linhas)
    print(texto)
    if argv:
        open(argv[0], "w", encoding="utf-8").write(texto)


if __name__ == "__main__":
    main()
