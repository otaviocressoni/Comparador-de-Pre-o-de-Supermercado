"""Giga Atacado (giga.com.vc, VTEX). Loja de Campinas: Rod. Dom Pedro I, km 139.

A busca de catálogo funciona sem bloqueio. Se a região do CEP não for encontrada,
o preço é gravado como 'padrao-site' (a confirmar se é igual ao da loja de Campinas).
"""
from . import vtex

MERCADO = "giga"
BASE = "https://www.giga.com.vc"


def coletar(cep: str = "13010000"):
    yield from vtex.coletar(BASE, cep, "campinas", inteligente=False)
