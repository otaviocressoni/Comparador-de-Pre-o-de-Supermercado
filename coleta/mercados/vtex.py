"""Lojas na plataforma VTEX (Atacadão e Giga): busca pública por termo, com a região do CEP.

Fluxo: descobre a região do CEP (lojas que atendem) e busca produtos por termos comuns
de compra de mercado. Cada produto vem com preço da região e código de barras (EAN).
Os sites limitam a velocidade, então a coleta é lenta (pausa entre buscas).
"""
import time
import urllib.parse

from ..rede import Limitado, baixar_json

TERMOS = [
    "arroz", "feijao", "acucar", "cafe", "oleo de soja", "azeite", "leite", "leite condensado",
    "creme de leite", "macarrao", "farinha de trigo", "farinha de mandioca", "fuba", "sal",
    "molho de tomate", "extrato de tomate", "maionese", "ketchup", "vinagre", "tempero",
    "achocolatado", "biscoito", "bolacha", "pao de forma", "margarina", "manteiga", "queijo",
    "presunto", "iogurte", "requeijao", "ovos", "frango", "carne moida", "linguica", "salsicha",
    "atum", "sardinha", "milho em conserva", "ervilha", "aveia", "cereal", "suco", "refrigerante",
    "agua mineral", "cerveja", "papel higienico", "sabao em po", "sabao liquido", "amaciante",
    "detergente", "agua sanitaria", "desinfetante", "esponja", "creme dental", "sabonete",
    "shampoo", "desodorante", "fralda", "racao",
]


def regiao_do_cep(base: str, cep: str) -> str | None:
    d = baixar_json(f"{base}/api/checkout/pub/regions?country=BRA&postalCode={cep}")
    return d[0]["id"] if d else None


def _item(base: str, p: dict) -> dict | None:
    it = p["items"][0]
    oferta = it["sellers"][0]["commertialOffer"]
    if not oferta.get("Price"):
        return None
    return {
        "codigo": str(p["productId"]),
        "nome": p["productName"],
        "marca": p.get("brand"),
        "ean": it.get("ean") or None,
        "url": f"{base}/{p.get('linkText', '')}/p",
        "preco": float(oferta["Price"]),
    }


def buscar(base: str, termo: str, regiao: str | None, inteligente: bool, qtd: int = 50) -> list[dict]:
    if inteligente:
        q = {"query": termo, "count": qtd, "page": 1, "locale": "pt-BR", "hideUnavailableItems": "true"}
        if regiao:
            q["regionId"] = regiao
        url = f"{base}/api/io/_v/api/intelligent-search/product_search/?{urllib.parse.urlencode(q)}"
        return baixar_json(url).get("products", [])
    q = {"ft": termo, "_from": 0, "_to": min(qtd, 50) - 1}
    if regiao:
        q["regionId"] = regiao
    return baixar_json(f"{base}/api/catalog_system/pub/products/search?"
                       f"{urllib.parse.urlencode(q, quote_via=urllib.parse.quote)}")


def coletar(base: str, cep: str, nome_regiao: str, regiao_fixa: str | None = None,
            inteligente: bool = True, pausa_s: float = 4.0):
    """Gera (regiao, item). Se não achar a região do CEP, usa o preço padrão do site."""
    try:
        regiao = regiao_fixa or regiao_do_cep(base, cep)
    except Limitado:
        regiao = None
    rotulo = nome_regiao if regiao else "padrao-site"
    vistos = set()
    bloqueios = 0
    for termo in TERMOS:
        try:
            produtos = buscar(base, termo, regiao, inteligente)
            bloqueios = 0
        except Limitado as e:
            bloqueios += 1
            yield rotulo, {"erro": f"{termo}: site pediu para parar ({e})"}
            if bloqueios >= 2:
                return  # o site está bloqueando: para hoje e tenta de novo amanhã
            produtos = []
        except Exception as e:  # noqa: BLE001
            yield rotulo, {"erro": f"{termo}: {e}"}
            produtos = []
        for p in produtos:
            item = _item(base, p)
            if item and item["codigo"] not in vistos:
                vistos.add(item["codigo"])
                yield rotulo, item
        time.sleep(pausa_s)
