import unittest

from coleta import equivalencia as eq


def p(mercado, codigo, nome, marca="", ean=None):
    return eq.preparar((mercado, codigo, nome, marca, ean))


def grupos(*produtos):
    r = eq.agrupar(list(produtos))
    return {k: v[0] for k, v in r.items()}


class TestTamanho(unittest.TestCase):
    def test_converte_unidades(self):
        self.assertEqual(eq.tamanho(eq.normalizar("Arroz Tipo 1 Namorado 5 Kg")), ("g", 5000.0))
        self.assertEqual(eq.tamanho(eq.normalizar("Refrigerante 2L")), ("ml", 2000.0))


class TestAgrupar(unittest.TestCase):
    def test_mesmo_produto_nomes_diferentes(self):
        g = grupos(p("tenda", "1", "Arroz Namorado Branco Tipo 1 5kg", "Namorado"),
                   p("giga", "2", "Arroz Tipo 1 Namorado 5 Kg", "Sem Marca"))
        self.assertEqual(g[("tenda", "1")], g[("giga", "2")])

    def test_ean_igual(self):
        g = grupos(p("atacadao", "1", "Arroz Camil 5kg", ean="789"),
                   p("giga", "9", "ARROZ CAMIL T1 5KG", ean="789"))
        self.assertEqual(g[("atacadao", "1")], g[("giga", "9")])

    def test_tamanho_diferente_nao_junta(self):
        g = grupos(p("tenda", "1", "Arroz Tipo 1 Camil 2kg", "Camil"),
                   p("giga", "2", "Arroz Tipo 1 Camil 5kg", "Camil"))
        self.assertNotEqual(g[("tenda", "1")], g[("giga", "2")])

    def test_variacao_diferente_nao_junta(self):
        g = grupos(p("tenda", "1", "Arroz Integral Camil 1kg", "Camil"),
                   p("giga", "2", "Arroz Tipo 1 Camil 1kg", "Camil"))
        self.assertNotEqual(g[("tenda", "1")], g[("giga", "2")])
        g = grupos(p("tenda", "1", "Macarrão Pena com Ovos Adria 500g", "Adria"),
                   p("giga", "2", "Macarrão Parafuso Com Ovos Adria 500g", "Adria"))
        self.assertNotEqual(g[("tenda", "1")], g[("giga", "2")])

    def test_marca_diferente_nao_junta(self):
        g = grupos(p("tenda", "1", "Açúcar Refinado União 1kg", "União"),
                   p("giga", "2", "Açúcar Refinado Caravelas 1kg", "Caravelas"))
        self.assertNotEqual(g[("tenda", "1")], g[("giga", "2")])

    def test_dois_do_mesmo_mercado_nao_entram_no_grupo_por_nome(self):
        g = grupos(p("tenda", "1", "Feijão Carioca Kicaldo 1kg", "Kicaldo"),
                   p("giga", "2", "Feijão Carioca Kicaldo Pacote 1kg", "Kicaldo"),
                   p("giga", "3", "Feijão Carioca Kicaldo 1kg", "Kicaldo"))
        self.assertEqual(sum(g[("tenda", "1")] == g[k] for k in [("giga", "2"), ("giga", "3")]), 1)


if __name__ == "__main__":
    unittest.main()
