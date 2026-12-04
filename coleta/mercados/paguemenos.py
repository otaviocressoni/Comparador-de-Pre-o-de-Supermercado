"""Pague Menos (superpaguemenos.com.br, VTEX).

A busca de catálogo funciona sem bloqueio (testado no robô do GitHub em dez/2026).
A região do CEP devolve 429, então o preço é gravado como 'padrao-site', igual ao Giga.
"""
from . import vtex

MERCADO = "paguemenos"
BASE = "https://www.superpaguemenos.com.br"


def coletar(cep: str = "13010000"):
    yield from vtex.coletar(BASE, cep, "campinas", inteligente=False)
