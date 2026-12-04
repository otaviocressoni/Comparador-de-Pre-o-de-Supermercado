"""Sam's Club (samsclub.com.br, VTEX). Lojas: Campinas (Dom Pedro) e Indaiatuba.

A busca de catálogo funciona sem bloqueio (testado no robô do GitHub em dez/2026).
A região do CEP devolve 429, então o preço é gravado como 'padrao-site', igual ao Giga.
Para comprar no Sam's é preciso ser sócio (cartão anual).
"""
from . import vtex

MERCADO = "sams"
BASE = "https://www.samsclub.com.br"


def coletar(cep: str = "13010000"):
    yield from vtex.coletar(BASE, cep, "campinas", inteligente=False)
