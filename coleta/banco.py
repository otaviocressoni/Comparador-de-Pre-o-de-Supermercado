"""Banco de preços em SQLite (um arquivo, grátis, sem servidor).

Tabelas:
- produtos: cada produto de cada mercado (nome, marca, código de barras).
- precos: um preço por produto, região e dia (histórico).
- coletas: registro de cada execução do robô.
"""
import sqlite3
from datetime import datetime, timezone

ESQUEMA = """
CREATE TABLE IF NOT EXISTS produtos (
    mercado TEXT NOT NULL,
    codigo TEXT NOT NULL,
    nome TEXT NOT NULL,
    marca TEXT,
    ean TEXT,
    url TEXT,
    atualizado_em TEXT NOT NULL,
    PRIMARY KEY (mercado, codigo)
);
CREATE INDEX IF NOT EXISTS produtos_ean ON produtos (ean);

CREATE TABLE IF NOT EXISTS precos (
    mercado TEXT NOT NULL,
    codigo TEXT NOT NULL,
    regiao TEXT NOT NULL,          -- ex.: 'campinas' ou 'padrao-site'
    dia TEXT NOT NULL,             -- AAAA-MM-DD
    preco REAL NOT NULL,
    preco_atacado REAL,
    qtd_atacado INTEGER,
    so_online INTEGER NOT NULL DEFAULT 0,
    coletado_em TEXT NOT NULL,     -- data e hora UTC
    PRIMARY KEY (mercado, codigo, regiao, dia)
);

CREATE TABLE IF NOT EXISTS coletas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mercado TEXT NOT NULL,
    inicio TEXT NOT NULL,
    fim TEXT,
    itens INTEGER DEFAULT 0,
    falhas INTEGER DEFAULT 0,
    observacao TEXT
);
"""


def agora() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def abrir(caminho: str) -> sqlite3.Connection:
    con = sqlite3.connect(caminho)
    con.executescript(ESQUEMA)
    return con


def gravar(con: sqlite3.Connection, mercado: str, regiao: str, item: dict) -> None:
    """Grava produto e preço do dia. Uma nova coleta no mesmo dia substitui a anterior."""
    quando = agora()
    con.execute(
        """INSERT INTO produtos (mercado, codigo, nome, marca, ean, url, atualizado_em)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (mercado, codigo) DO UPDATE SET
             nome=excluded.nome, marca=excluded.marca,
             ean=COALESCE(excluded.ean, produtos.ean), url=excluded.url,
             atualizado_em=excluded.atualizado_em""",
        (mercado, item["codigo"], item["nome"], item.get("marca"), item.get("ean") or None,
         item.get("url"), quando),
    )
    con.execute(
        """INSERT OR REPLACE INTO precos
           (mercado, codigo, regiao, dia, preco, preco_atacado, qtd_atacado, so_online, coletado_em)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (mercado, item["codigo"], regiao, quando[:10], item["preco"], item.get("preco_atacado"),
         item.get("qtd_atacado"), int(bool(item.get("so_online"))), quando),
    )
