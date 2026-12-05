"""Lojas na plataforma VTEX (Atacadão e Giga): busca pública por termo, com a região do CEP.

Fluxo: descobre a região do CEP (lojas que atendem) e busca produtos por termos comuns
de compra de mercado. Cada produto vem com preço da região e código de barras (EAN).
Os sites limitam a velocidade, então a coleta é lenta (pausa entre buscas).
"""
import os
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

# Mais termos (dez/2026): marcas e itens comuns, para achar mais produtos por rede.
TERMOS_EXTRA = [
    "arroz integral", "arroz parboilizado", "feijao preto", "feijao carioca", "lentilha", "grao de bico",
    "cafe em po", "cafe soluvel", "cafe capsula", "cha", "acucar refinado", "acucar cristal", "adocante",
    "oleo de girassol", "oleo de milho", "farofa", "polvilho", "amido de milho", "fermento", "gelatina",
    "pudim", "mistura para bolo", "granola", "leite em po", "leite integral", "leite desnatado",
    "bebida lactea", "nata", "chantilly", "queijo mussarela", "queijo prato", "queijo parmesao",
    "requeijao cremoso", "cream cheese", "mortadela", "salame", "peito de peru", "bacon", "hamburguer",
    "nuggets", "empanado", "pizza congelada", "lasanha", "pao de queijo", "batata congelada",
    "legumes congelados", "sorvete", "picanha", "alcatra", "contra file", "costela", "file de frango",
    "coxa de frango", "asa de frango", "carne suina", "peixe", "tilapia", "camarao", "file de merluza",
    "banana", "maca", "laranja", "limao", "tomate", "batata", "cebola", "alho", "cenoura", "alface",
    "mamao", "melancia", "uva", "abacaxi", "ovo branco", "ovo vermelho", "pao frances", "torrada",
    "bisnaguinha", "biscoito recheado", "biscoito agua e sal", "cream cracker", "wafer", "chocolate",
    "bombom", "bala", "chiclete", "salgadinho", "batata palha", "amendoim", "pipoca", "castanha",
    "macarrao instantaneo", "espaguete", "parafuso", "penne", "molho pronto", "molho branco",
    "catchup", "mostarda", "azeitona", "palmito", "champignon", "seleta de legumes", "creme de milho",
    "caldo", "sazon", "pimenta", "oregano", "colorau", "cominho", "canela", "coco ralado",
    "leite de coco", "doce de leite", "geleia", "mel", "achocolatado em po", "cereal matinal",
    "suco em po", "suco integral", "nectar", "agua com gas", "energetico", "isotonico", "cha gelado",
    "coca cola", "guarana", "refrigerante 2 litros", "cerveja lata", "vinho", "cachaca", "vodka",
    "papel toalha", "guardanapo", "saco de lixo", "filme pvc", "papel aluminio", "lava loucas",
    "limpador multiuso", "alcool", "lustra moveis", "limpa vidros", "tira manchas", "alvejante",
    "sabao em barra", "pano de chao", "vassoura", "inseticida", "repelente", "escova de dente",
    "fio dental", "enxaguante bucal", "condicionador", "creme para cabelo", "sabonete liquido",
    "absorvente", "protetor solar", "hidratante", "aparelho de barbear", "lenco umedecido",
    "fralda geriatrica", "papinha", "leite infantil", "racao gato", "racao cachorro", "areia gato",
    "carvao", "pilha", "lampada", "fosforo", "vela",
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


def buscar(base: str, termo: str, regiao: str | None, inteligente: bool, qtd: int = 50,
           pagina: int = 1) -> list[dict]:
    if inteligente:
        q = {"query": termo, "count": qtd, "page": pagina, "locale": "pt-BR", "hideUnavailableItems": "true"}
        if regiao:
            q["regionId"] = regiao
        url = f"{base}/api/io/_v/api/intelligent-search/product_search/?{urllib.parse.urlencode(q)}"
        return baixar_json(url).get("products", [])
    inicio = (pagina - 1) * min(qtd, 50)
    q = {"ft": termo, "_from": inicio, "_to": inicio + min(qtd, 50) - 1}
    if regiao:
        q["regionId"] = regiao
    return baixar_json(f"{base}/api/catalog_system/pub/products/search?"
                       f"{urllib.parse.urlencode(q, quote_via=urllib.parse.quote)}")


def coletar(base: str, cep: str, nome_regiao: str, regiao_fixa: str | None = None,
            inteligente: bool = True, pausa_s: float | None = None, termos: list[str] | None = None,
            paginas: int = 1):
    """Gera (regiao, item). Se não achar a região do CEP, usa o preço padrão do site."""
    try:
        regiao = regiao_fixa or regiao_do_cep(base, cep)
    except Limitado:
        regiao = None
    rotulo = nome_regiao if regiao else "padrao-site"
    if pausa_s is None:
        pausa_s = float(os.environ.get("COLETA_PAUSA_S", "4"))
    if termos is None and os.environ.get("COLETA_AMPLA") == "1":
        termos, paginas = TERMOS + TERMOS_EXTRA, max(paginas, 2)
    vistos = set()
    bloqueios = 0
    curtos = set()  # termos cuja página anterior veio incompleta: não há próxima página
    for termo, pagina in ((t, n) for t in (termos or TERMOS) for n in range(1, paginas + 1)):
        if termo in curtos:
            continue
        try:
            produtos = buscar(base, termo, regiao, inteligente, pagina=pagina)
            bloqueios = 0
            if len(produtos) < 50:
                curtos.add(termo)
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
