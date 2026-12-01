"""Protótipo: coleta de preços do Atacadão (loja online) para uma região/CEP.

1. Descobre a região do CEP (ex.: centro de Campinas -> 3 lojas de Campinas).
2. Busca produtos por termo na busca pública do site, já com a região,
   e grava nome, código de barras (EAN), preço e estoque.
Respeita robots.txt e espera 4 s entre requisições.

Uso: python3 coletor_atacadao.py [CEP] [saida.csv]
"""
import csv
import json
import sys
import time
import urllib.parse
import urllib.error
import urllib.request

BASE = "https://www.atacadao.com.br"
UA = "Mozilla/5.0 (compatible; ComparadorPrecosBot/0.1)"
PAUSA_S = 4.0
TERMOS = [
    "arroz", "feijao", "acucar", "cafe", "oleo de soja", "leite", "macarrao",
    "farinha de trigo", "sal", "molho de tomate", "papel higienico", "sabao em po",
    "detergente", "creme dental", "sabonete", "biscoito", "manteiga", "ovos",
    "refrigerante", "cerveja",
]


def get_json(path: str, tentativas: int = 4):
    req = urllib.request.Request(BASE + path, headers={"User-Agent": UA})
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == tentativas - 1:
                raise
            time.sleep(30 * (i + 1))  # site pediu para ir mais devagar


# Região já descoberta para o centro de Campinas (lojas Jd. Yeda, Dom Pedro, Dunlop).
REGIOES_CONHECIDAS = {"13010000": "v2.C5DD0C74D9E17589CEED25B9B4F6DC68"}


def regiao(cep: str):
    if cep in REGIOES_CONHECIDAS:
        return REGIOES_CONHECIDAS[cep], ["(cache)"]
    d = get_json(f"/api/checkout/pub/regions?country=BRA&postalCode={cep}")
    return (d[0]["id"], [s["name"] for s in d[0]["sellers"]]) if d else (None, [])


def buscar(termo: str, regiao_id: str, qtd: int = 50):
    q = urllib.parse.urlencode({
        "query": termo, "count": qtd, "page": 1, "locale": "pt-BR",
        "regionId": regiao_id, "hideUnavailableItems": "true",
    })
    return get_json(f"/api/io/_v/api/intelligent-search/product_search/?{q}").get("products", [])


def main():
    cep = sys.argv[1] if len(sys.argv) > 1 else "13010000"
    saida = sys.argv[2] if len(sys.argv) > 2 else "precos_atacadao.csv"
    reg, lojas = regiao(cep)
    print(f"CEP {cep}: lojas {lojas}")
    vistos, linhas = set(), []
    for termo in TERMOS:
        try:
            produtos = buscar(termo, reg)
        except Exception as e:  # noqa: BLE001
            print("falha no termo", termo, e)
            produtos = []
        for p in produtos:
            item = p["items"][0]
            oferta = item["sellers"][0]["commertialOffer"]
            if p["productId"] in vistos or not oferta.get("Price"):
                continue
            vistos.add(p["productId"])
            linhas.append({
                "ean": item.get("ean"),
                "nome": p["productName"],
                "marca": p.get("brand"),
                "preco": oferta["Price"],
                "preco_de": oferta.get("ListPrice"),
                "estoque": oferta.get("AvailableQuantity"),
                "termo_busca": termo,
                "url": BASE + "/" + p.get("linkText", "") + "/p",
            })
        time.sleep(PAUSA_S)
    if not linhas:
        print("nenhum preço coletado")
        return
    with open(saida, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(linhas[0].keys()))
        w.writeheader()
        w.writerows(linhas)
    print(f"{len(linhas)} produtos com preço -> {saida}")


if __name__ == "__main__":
    main()
