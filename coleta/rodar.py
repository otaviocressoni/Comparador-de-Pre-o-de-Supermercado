"""Roda a coleta de todos os mercados e grava no banco.

Uso: python3 -m coleta.rodar [caminho_do_banco] [--so tenda,giga] [--tenda-por-noite N]
"""
import argparse
import sys

from . import banco
from .mercados import atacadao, giga, paguemenos, sams, savegnago, tenda

# Os mais rápidos primeiro, para o Tenda (o mais demorado) nunca deixar os outros sem coleta.
MERCADOS = {
    "giga": lambda a: giga.coletar(),
    "sams": lambda a: sams.coletar(),
    "savegnago": lambda a: savegnago.coletar(),
    "paguemenos": lambda a: paguemenos.coletar(),
    "atacadao": lambda a: atacadao.coletar(),
    "tenda": lambda a: tenda.coletar(por_noite=a.tenda_por_noite),
}


def rodar(con, nome: str, gerador, limite: int | None = None) -> tuple[int, int]:
    cid = con.execute("INSERT INTO coletas (mercado, inicio) VALUES (?, ?)", (nome, banco.agora())).lastrowid
    itens = falhas = 0
    regioes = set()
    erros = []
    for regiao, item in gerador:
        if "erro" in item:
            falhas += 1
            erros.append(item["erro"])
            continue
        banco.gravar(con, nome, regiao, item)
        regioes.add(regiao)
        itens += 1
        if itens % 200 == 0:
            con.commit()
        if limite and itens >= limite:
            break
    obs = f"regioes={sorted(regioes)}" + (f"; erros: {' | '.join(erros[:5])}" if erros else "")
    con.execute("UPDATE coletas SET fim=?, itens=?, falhas=?, observacao=? WHERE id=?",
                (banco.agora(), itens, falhas, obs, cid))
    con.commit()
    return itens, falhas


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("banco", nargs="?", default="precos.db")
    ap.add_argument("--so", default=",".join(MERCADOS))
    ap.add_argument("--tenda-por-noite", type=int, default=800)
    ap.add_argument("--limite", type=int, default=None, help="máximo de itens por mercado (testes)")
    a = ap.parse_args(argv)
    con = banco.abrir(a.banco)
    total_ok = 0
    for nome in a.so.split(","):
        try:
            ok, ruins = rodar(con, nome, MERCADOS[nome](a), a.limite)
        except Exception as e:  # noqa: BLE001 — um mercado fora do ar não para os outros
            con.commit()
            print(f"{nome}: falhou ({e})", flush=True)
            continue
        total_ok += ok
        print(f"{nome}: {ok} preços, {ruins} falhas", flush=True)
    return 0 if total_ok else 1


if __name__ == "__main__":
    sys.exit(main())
