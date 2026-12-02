"""Tenda Atacado: lista pública de produtos (sitemap) + página de cada produto.

O robots.txt permite /produto/. Cada página traz preço, preço de atacado e estoque
no próprio HTML. O preço é o padrão do site (o Tenda diz que pode variar por região).
Para caber no limite grátis, cada noite coleta uma fatia do catálogo e gira as fatias.
"""
import json
import re
import time
from datetime import date

from ..rede import baixar

MERCADO = "tenda"
REGIAO = "padrao-site"
SITEMAP = "https://www.tendaatacado.com.br/google-sitemap/sitemap-produtos.xml"
PAUSA_S = 1.0


def urls_do_dia(por_noite: int, hoje: date | None = None) -> list[str]:
    urls = re.findall(r"<loc>([^<]+/produto/[^<]+)</loc>", baixar(SITEMAP).decode("utf-8", "replace"))
    if not urls or por_noite >= len(urls):
        return urls
    fatias = -(-len(urls) // por_noite)
    n = (hoje or date.today()).toordinal() % fatias
    return urls[n * por_noite:(n + 1) * por_noite]


def ler_pagina(html: str) -> dict | None:
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        return None
    p = json.loads(m.group(1)).get("props", {}).get("pageProps", {}).get("product")
    if not p or not p.get("price"):
        return None
    atacado = p.get("wholesalePrices") or []
    specs = {s.get("name"): s.get("value") for s in p.get("specifications") or []}
    return {
        "codigo": p["sku"],
        "nome": p["name"],
        "marca": specs.get("Marca") or "",
        "ean": None,  # o Tenda não publica código de barras
        "url": p.get("url"),
        "preco": float(p["price"]),
        "preco_atacado": float(atacado[0]["price"]) if atacado else None,
        "qtd_atacado": int(atacado[0]["minQuantity"]) if atacado else None,
        "so_online": bool(p.get("onlyDelivery")),
    }


def coletar(por_noite: int = 1500):
    """Gera (regiao, item) para cada produto coletado."""
    for url in urls_do_dia(por_noite):
        try:
            item = ler_pagina(baixar(url).decode("utf-8", "replace"))
        except Exception as e:  # noqa: BLE001 — um produto com erro não para a coleta
            yield REGIAO, {"erro": f"{url}: {e}"}
            item = None
        if item:
            yield REGIAO, item
        time.sleep(PAUSA_S)
