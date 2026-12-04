"""Gera o arquivo de preços que o app Cotei lê (JSON compacto).

Pega o preço mais recente de cada produto (últimos 7 dias) e junta com a lista de
lojas (coleta/lojas.json). O app baixa esse arquivo e funciona sem internet depois.

Uso: python3 -m coleta.exportar_app precos.db saida.json
"""
import json
import sqlite3
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from .equivalencia import normalizar, tamanho

LOJAS = Path(__file__).with_name("lojas.json")
DIAS_VALIDOS = 7
VERSAO = 1


def etiqueta_tamanho(nome: str) -> str | None:
    """'Arroz 5 kg' -> 'g5000'; 'Leite 1L c/ 12' -> 'ml1000x12'. O app gera a mesma etiqueta."""
    t = tamanho(normalizar(nome))
    if not t:
        return None
    valor = f"{t[1]:g}"
    return f"{t[0]}{valor}" + (f"x{t[2]}" if len(t) > 2 else "")


def exportar(con: sqlite3.Connection, hoje: date | None = None) -> dict:
    hoje = hoje or datetime.now(timezone.utc).date()
    desde = (hoje - timedelta(days=DIAS_VALIDOS)).isoformat()
    tem_equiv = con.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='equivalencias'").fetchone()
    grupo_sql = "e.grupo" if tem_equiv else "NULL"
    join_equiv = ("LEFT JOIN equivalencias e ON e.mercado = p.mercado AND e.codigo = p.codigo"
                  if tem_equiv else "")
    linhas = con.execute(f"""
        SELECT p.mercado, p.nome, pr.preco, pr.preco_atacado, pr.qtd_atacado, pr.so_online,
               {grupo_sql}, pr.coletado_em
        FROM precos pr
        JOIN (SELECT mercado, codigo, MAX(dia) AS dia FROM precos WHERE dia >= ?
              GROUP BY mercado, codigo) ult
          ON ult.mercado = pr.mercado AND ult.codigo = pr.codigo AND ult.dia = pr.dia
        JOIN produtos p ON p.mercado = pr.mercado AND p.codigo = pr.codigo
        {join_equiv}
        ORDER BY p.mercado, p.nome
    """, (desde,)).fetchall()

    redes, produtos, atualizado = [], [], {}
    for mercado, nome, preco, p_atac, q_atac, online, grupo, quando in linhas:
        if mercado not in redes:
            redes.append(mercado)
        atualizado[mercado] = max(atualizado.get(mercado, ""), quando)
        produtos.append([redes.index(mercado), nome.strip(), preco, p_atac, q_atac,
                         int(online), grupo, etiqueta_tamanho(nome)])

    lojas = [l for l in json.loads(LOJAS.read_text(encoding="utf-8"))["lojas"] if l["rede"] in redes]
    return {
        "versao": VERSAO,
        "gerado_em": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "redes": redes,
        "atualizado_em": atualizado,
        "lojas": lojas,
        # [rede, nome, preço, preço atacado, qtd atacado, só online, grupo, tamanho]
        "produtos": produtos,
    }


def main(argv=None):
    argv = argv if argv is not None else sys.argv[1:]
    banco, saida = argv[0], argv[1]
    dados = exportar(sqlite3.connect(banco))
    Path(saida).write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(dados['produtos'])} produtos, {len(dados['lojas'])} lojas -> {saida}")


if __name__ == "__main__":
    main()
