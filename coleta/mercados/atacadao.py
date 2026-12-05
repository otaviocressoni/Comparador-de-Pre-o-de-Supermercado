"""Atacadão (loja online VTEX). Região do centro de Campinas: lojas Jd. Yeda, Dom Pedro e Dunlop.

O site recusa (429) quando os pedidos vêm rápido. Por isso o Atacadão roda numa coleta
separada, à tarde, com pausa longa entre buscas (ATACADAO_PAUSA_S, padrão 20 s).
"""
import os

from . import vtex

MERCADO = "atacadao"
BASE = "https://www.atacadao.com.br"
# Região descoberta em 01/12/2026 para o CEP 13010-000; usada se a consulta do CEP falhar.
REGIAO_CAMPINAS = "v2.C5DD0C74D9E17589CEED25B9B4F6DC68"


def coletar(cep: str = "13010000"):
    regiao = None
    try:
        regiao = vtex.regiao_do_cep(BASE, cep)
    except Exception:  # noqa: BLE001
        pass
    yield from vtex.coletar(BASE, cep, "campinas", regiao_fixa=regiao or REGIAO_CAMPINAS,
                            inteligente=True, termos=vtex.TERMOS, paginas=1,
                            pausa_s=float(os.environ.get("ATACADAO_PAUSA_S", "20")))
