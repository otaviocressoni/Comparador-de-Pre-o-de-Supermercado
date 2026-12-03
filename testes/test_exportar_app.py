import sqlite3
import unittest
from datetime import date

from coleta import banco, exportar_app


class TestExportar(unittest.TestCase):
    def setUp(self):
        self.con = banco.abrir(":memory:")
        hoje = banco.agora()[:10]
        rows = [("giga", "1", "Arroz Tipo 1 Camil 5 Kg", hoje, 25.9),
                ("tenda", "9", "Arroz Camil 5kg", hoje, 24.5),
                ("tenda", "8", "Feijão Velho 1kg", "2020-01-01", 5.0)]
        for m, c, n, d, p in rows:
            self.con.execute("INSERT INTO produtos VALUES (?,?,?,?,?,?,?)", (m, c, n, None, None, None, d))
            self.con.execute("INSERT INTO precos VALUES (?,?,?,?,?,?,?,?,?)",
                             (m, c, "padrao-site", d, p, None, None, 0, d + "T10:00:00+00:00"))

    def test_so_precos_recentes_e_lojas_com_dados(self):
        d = exportar_app.exportar(self.con)
        self.assertEqual(sorted(d["redes"]), ["giga", "tenda"])
        self.assertEqual(len(d["produtos"]), 2)
        self.assertEqual({l["rede"] for l in d["lojas"]}, {"giga", "tenda"})
        self.assertTrue(all(p[7] == "g5000" for p in d["produtos"]))

    def test_etiqueta_tamanho(self):
        self.assertEqual(exportar_app.etiqueta_tamanho("Leite Integral 1L"), "ml1000")
        self.assertEqual(exportar_app.etiqueta_tamanho("Café 500g"), "g500")
        self.assertIsNone(exportar_app.etiqueta_tamanho("Banana"))


if __name__ == "__main__":
    unittest.main()
