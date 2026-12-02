import json
import unittest

from coleta import banco
from coleta.mercados import tenda


def pagina_tenda(produto):
    dados = {"props": {"pageProps": {"product": produto}}}
    return f'<html><script id="__NEXT_DATA__" type="application/json">{json.dumps(dados)}</script></html>'


class TestTenda(unittest.TestCase):
    def test_le_preco_e_atacado(self):
        item = tenda.ler_pagina(pagina_tenda({
            "sku": "948246-UN", "name": "Biscoito Água e Sal Marilan 300g", "price": 6.49,
            "wholesalePrices": [{"minQuantity": 4, "price": 5.99}],
            "specifications": [{"name": "Marca", "value": "Marilan"}], "onlyDelivery": False,
        }))
        self.assertEqual(item["preco"], 6.49)
        self.assertEqual((item["preco_atacado"], item["qtd_atacado"]), (5.99, 4))
        self.assertEqual(item["marca"], "Marilan")

    def test_sem_preco_e_ignorado(self):
        self.assertIsNone(tenda.ler_pagina(pagina_tenda({"sku": "1", "name": "x", "price": 0})))
        self.assertIsNone(tenda.ler_pagina("<html></html>"))


class TestBanco(unittest.TestCase):
    def test_grava_e_substitui_no_mesmo_dia(self):
        con = banco.abrir(":memory:")
        item = {"codigo": "1", "nome": "Arroz 5kg", "ean": "789", "preco": 20.0}
        banco.gravar(con, "giga", "campinas", item)
        banco.gravar(con, "giga", "campinas", {**item, "preco": 19.5})
        self.assertEqual(con.execute("SELECT preco FROM precos").fetchall(), [(19.5,)])
        self.assertEqual(con.execute("SELECT ean FROM produtos").fetchone(), ("789",))


if __name__ == "__main__":
    unittest.main()
