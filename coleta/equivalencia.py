"""Junta produtos iguais vendidos em mercados diferentes.

Regras, em ordem:
1. Mesmo código de barras (EAN) -> mesmo produto (Atacadão e Giga publicam EAN).
2. Sem EAN (Tenda): mesmo tamanho (ex.: 5 kg), mesma marca, mesmas variações
   (integral, extraforte, zero...) e nomes parecidos.
O resultado vai para a tabela `equivalencias`: cada grupo é um produto único.

Uso: python3 -m coleta.equivalencia precos.db
"""
import re
import sqlite3
import sys
import unicodedata
from collections import defaultdict

ESQUEMA = """
CREATE TABLE IF NOT EXISTS equivalencias (
    grupo INTEGER NOT NULL,
    mercado TEXT NOT NULL,
    codigo TEXT NOT NULL,
    metodo TEXT NOT NULL,       -- 'ean', 'nome' ou 'unico'
    confianca REAL NOT NULL,    -- 1.0 = certeza (EAN)
    PRIMARY KEY (mercado, codigo)
);
"""

SIMILARIDADE_MINIMA = 0.75

# Palavras que não ajudam a distinguir produtos (embalagem, preposições, descrições genéricas).
IGNORAR = {
    "de", "da", "do", "das", "dos", "e", "com", "em", "a", "o", "para", "c", "p", "tipo",
    "pacote", "pct", "sache", "sachet", "almofada", "caixa", "cx", "lata", "garrafa", "pet",
    "pote", "frasco", "embalagem", "refil", "vacuo", "torrado", "moido", "polido",
    "unidade", "unidades", "un", "und", "gr", "g", "kg", "ml", "l", "lt", "litro", "litros",
    "marca",
}
# Variações que mudam o produto: precisam ser iguais dos dois lados.
VARIACOES = {
    "integral", "parboilizado", "parboilizada", "extraforte", "extra", "forte", "gourmet",
    "light", "zero", "diet", "descafeinado", "soluvel", "capsula", "capsulas", "organico",
    "lactose", "desnatado", "semidesnatado", "tradicional", "premium", "arboreo", "japones",
    "carioca", "preto", "fradinho", "cristal", "refinado", "mascavo", "demerara", "liquido",
    "po", "granulado", "mini", "kids", "infantil", "branco", "rajado", "vermelho", "bolinha",
    "jalo", "verde", "farinha", "flocos", "sem", "gluten",
    # formatos de macarrão
    "pena", "penne", "gravata", "farfalle", "conchinha", "concha", "nhoque", "parafuso", "fusilli",
    "espaguete", "espaguetinho", "cabelo", "anjo", "fidelinho", "ninho", "padre", "nosso", "aletria",
    "furadinho", "talharim", "alfabeto", "letrinha", "lasanha", "ave", "maria", "argolinha",
    "caracolino", "tubete", "rigatoni", "pappardelle", "parppadelle", "talharini",
}

_TAMANHO = re.compile(r"(\d+(?:[.,]\d+)?)\s*(kg|g|gr|mg|ml|l|lt|litros?)\b")
_QTD = re.compile(r"(?:\bc/?\s*|com\s+)?(\d+)\s*(?:un|und|unidades?|capsulas?)\b")
_UNIDADE = {"kg": ("g", 1000), "g": ("g", 1), "gr": ("g", 1), "mg": ("g", 0.001),
            "l": ("ml", 1000), "lt": ("ml", 1000), "litro": ("ml", 1000), "litros": ("ml", 1000),
            "ml": ("ml", 1)}


def normalizar(texto: str) -> str:
    t = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode().lower()
    t = t.replace("extra forte", "extraforte").replace("l'or", "lor")
    return re.sub(r"[^a-z0-9.,/ ]+", " ", t)


def tamanho(nome_norm: str) -> tuple | None:
    """'arroz 5 kg' -> ('g', 5000); com quantidade: ('g', 52, 10)."""
    m = _TAMANHO.search(nome_norm)
    q = _QTD.search(nome_norm)
    if not m:
        return ("un", int(q.group(1))) if q else None
    base, fator = _UNIDADE[m.group(2)]
    valor = round(float(m.group(1).replace(",", ".")) * fator, 1)
    return (base, valor, int(q.group(1))) if q else (base, valor)


def palavras(nome_norm: str) -> set[str]:
    sem_tamanho = _QTD.sub(" ", _TAMANHO.sub(" ", nome_norm))
    pal = {p for p in re.split(r"[ .,/]+", sem_tamanho) if p and p not in IGNORAR and not p.isdigit()}
    if "arroz" in pal and "farinha" not in pal:
        pal.discard("branco")  # "arroz branco" é o arroz comum
    if "sem" in pal and "gluten" not in pal and "lactose" not in pal:
        pal.discard("sem")
    return pal | ({"1"} if re.search(r"\btipo\s*1\b", nome_norm) else set())


def marca_norm(marca: str | None) -> set[str]:
    m = normalizar(marca or "")
    return set() if not m.strip() or "sem marca" in m else {p for p in m.split() if p not in IGNORAR}


def comparar(a: dict, b: dict) -> float:
    """0 a 1. Zero quando tamanho, marca ou variação não batem."""
    if a["tamanho"] is None or a["tamanho"] != b["tamanho"]:
        return 0.0
    if a["variacoes"] != b["variacoes"]:
        return 0.0
    # a marca de um precisa aparecer no nome (ou na marca) do outro
    for x, y in ((a, b), (b, a)):
        if x["marca"] and not (x["marca"] & (y["palavras"] | y["marca"])):
            return 0.0
    inter = a["palavras"] & b["palavras"]
    uniao = a["palavras"] | b["palavras"]
    return len(inter) / len(uniao) if uniao else 0.0


def preparar(linha) -> dict:
    mercado, codigo, nome, marca, ean = linha
    n = normalizar(nome)
    pal = palavras(n)
    return {"mercado": mercado, "codigo": codigo, "nome": nome, "ean": ean,
            "tamanho": tamanho(n), "palavras": pal, "variacoes": pal & VARIACOES,
            "marca": marca_norm(marca)}


class Grupos:
    def __init__(self):
        self.pai = {}

    def achar(self, x):
        self.pai.setdefault(x, x)
        while self.pai[x] != x:
            self.pai[x] = self.pai[self.pai[x]]
            x = self.pai[x]
        return x

    def unir(self, a, b):
        self.pai[self.achar(a)] = self.achar(b)


def agrupar(produtos: list[dict]) -> dict:
    """Devolve {(mercado, codigo): (grupo, metodo, confianca)}."""
    g = Grupos()
    metodo = {}
    chave = lambda p: (p["mercado"], p["codigo"])  # noqa: E731
    for p in produtos:
        g.achar(chave(p))

    # 1) EAN igual
    por_ean = defaultdict(list)
    for p in produtos:
        if p["ean"]:
            por_ean[p["ean"]].append(p)
    for mesmos in por_ean.values():
        for p in mesmos[1:]:
            g.unir(chave(p), chave(mesmos[0]))
        if len({p["mercado"] for p in mesmos}) > 1:
            for p in mesmos:
                metodo[chave(p)] = ("ean", 1.0)

    # 2) por nome: só entre mercados diferentes, mesmo tamanho, e o par tem que ser
    #    a melhor escolha dos dois lados (evita juntar "parafuso" com "pena").
    por_tamanho = defaultdict(list)
    for p in produtos:
        if p["tamanho"] and metodo.get(chave(p), ("",))[0] != "ean":
            por_tamanho[p["tamanho"]].append(p)
    pares = []
    for candidatos in por_tamanho.values():
        melhor = {}  # (produto, outro mercado) -> (nota, produto)
        for a in candidatos:
            for b in candidatos:
                if b["mercado"] == a["mercado"]:
                    continue
                s = comparar(a, b)
                k = (chave(a), b["mercado"])
                if s >= SIMILARIDADE_MINIMA and s > melhor.get(k, (0,))[0]:
                    melhor[k] = (s, b)
        for (ka, mb), (s, b) in melhor.items():
            volta = melhor.get((chave(b), ka[0]))
            if volta and chave(volta[1]) == ka and ka < chave(b):
                pares.append((s, ka, chave(b)))
    mercados_do_grupo = defaultdict(set)
    for p in produtos:
        mercados_do_grupo[g.achar(chave(p))].add(p["mercado"])
    for s, ka, kb in sorted(pares, reverse=True):
        ra, rb = g.achar(ka), g.achar(kb)
        if ra == rb or mercados_do_grupo[ra] & mercados_do_grupo[rb]:
            continue  # nunca dois produtos do mesmo mercado no grupo por nome
        g.unir(ka, kb)
        mercados_do_grupo[g.achar(kb)] = mercados_do_grupo[ra] | mercados_do_grupo[rb]
        for k in (ka, kb):
            if metodo.get(k, ("",))[0] != "ean":
                metodo[k] = ("nome", round(s, 2))

    ids = {}
    saida = {}
    for p in produtos:
        raiz = g.achar(chave(p))
        grupo = ids.setdefault(raiz, len(ids) + 1)
        saida[chave(p)] = (grupo, *metodo.get(chave(p), ("unico", 1.0)))
    return saida


def atualizar(con: sqlite3.Connection) -> dict:
    con.executescript(ESQUEMA)
    produtos = [preparar(r) for r in con.execute("SELECT mercado, codigo, nome, marca, ean FROM produtos")]
    grupos = agrupar(produtos)
    con.execute("DELETE FROM equivalencias")
    con.executemany(
        "INSERT INTO equivalencias (grupo, mercado, codigo, metodo, confianca) VALUES (?, ?, ?, ?, ?)",
        [(gr, m, c, met, conf) for (m, c), (gr, met, conf) in grupos.items()],
    )
    con.commit()
    em_varios = con.execute(
        "SELECT COUNT(*) FROM (SELECT grupo FROM equivalencias GROUP BY grupo HAVING COUNT(DISTINCT mercado) > 1)"
    ).fetchone()[0]
    return {"produtos": len(produtos), "grupos_em_2+_mercados": em_varios}


if __name__ == "__main__":
    print(atualizar(sqlite3.connect(sys.argv[1] if len(sys.argv) > 1 else "precos.db")))
