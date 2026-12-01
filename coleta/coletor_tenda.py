"""Protótipo: coleta de preços do Tenda Atacado pelas páginas públicas de produto.

Fonte: sitemap público (listado no robots.txt) + página de cada produto, que já
traz nome, preço, preço de atacado e estoque por loja embutidos no HTML.
Respeita robots.txt (só usa /produto/..., que é permitido) e espera 1 s entre
requisições.

Uso: python3 coletor_tenda.py [quantidade] [saida.csv]
"""
import csv
import json
import re
import sys
import time
import urllib.request

SITEMAP = "https://www.tendaatacado.com.br/google-sitemap/sitemap-produtos.xml"
UA = "Mozilla/5.0 (compatible; ComparadorPrecosBot/0.1)"
PAUSA_S = 1.0


def baixar(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def urls_produtos() -> list[str]:
    return re.findall(r"<loc>([^<]+/produto/[^<]+)</loc>", baixar(SITEMAP))


def ler_produto(html: str) -> dict | None:
    m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        return None
    p = json.loads(m.group(1))["props"]["pageProps"].get("product")
    if not p:
        return None
    atacado = p.get("wholesalePrices") or []
    specs = {s.get("name"): s.get("value") for s in p.get("specifications") or []}
    lojas_com_estoque = [i["branchId"] for i in p.get("inventory") or [] if i.get("totalAvailable", 0) > 0]
    return {
        "sku": p.get("sku"),
        "nome": p.get("name"),
        "marca": specs.get("Marca") or "",
        "departamento": (p.get("department") or {}).get("name"),
        "preco": p.get("price"),
        "preco_atacado": atacado[0]["price"] if atacado else "",
        "atacado_a_partir_de": atacado[0]["minQuantity"] if atacado else "",
        "disponivel": p.get("isAvailable"),
        "so_online": p.get("onlyDelivery"),
        "promocao": bool(p.get("promotion") or p.get("promotions")),
        "lojas_com_estoque": len(lojas_com_estoque),
        "url": p.get("url"),
    }


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 100
    saida = sys.argv[2] if len(sys.argv) > 2 else "precos_tenda.csv"
    urls = urls_produtos()
    print(f"{len(urls)} produtos no sitemap; coletando {n}")
    linhas, falhas = [], 0
    inicio = time.time()
    for url in urls[:n]:
        try:
            item = ler_produto(baixar(url))
            if item:
                linhas.append(item)
            else:
                falhas += 1
        except Exception as e:  # noqa: BLE001
            falhas += 1
            print("falha", url, e)
        time.sleep(PAUSA_S)
    with open(saida, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(linhas[0].keys()))
        w.writeheader()
        w.writerows(linhas)
    print(f"ok={len(linhas)} falhas={falhas} tempo={time.time() - inicio:.0f}s -> {saida}")


if __name__ == "__main__":
    main()
