# Coleta automática de preços

Robôs que buscam preços em sites públicos de mercados, sem serviços pagos.
Respeitam o robots.txt de cada site e fazem pausas entre pedidos.

| Rede | Fonte | Região do preço |
|---|---|---|
| Tenda | lista pública de produtos + página de cada produto (800 por noite, em rodízio) | padrão do site |
| Atacadão | busca pública da loja online, ~60 termos de mercado | Campinas (Jd. Yeda, Dom Pedro, Dunlop) |
| Giga | busca pública da loja online, ~60 termos de mercado | Campinas se o site informar; senão padrão do site |
| Sam's Club | busca pública da loja online, ~60 termos de mercado | padrão do site (região bloqueada) |
| Savegnago, Pague Menos | busca pública da loja online, ~60 termos de mercado | padrão do site (região bloqueada) |
| Assaí, Max | só encartes ou app | fora por enquanto |
| Delta, Cubatão (Araras) | sem loja online, só encarte | fora por enquanto |
| Carrefour, Pão de Açúcar | site recusa o robô (503/403, testado em dez/2026) | fora por enquanto |

## Como roda

- Todo dia às 03:00 (Brasília), o GitHub roda `.github/workflows/coleta-diaria.yml` com todas as redes menos o Atacadão.
- O Atacadão saiu da agenda: o site recusa os pedidos vindos do GitHub mesmo com 20 s de pausa
  (0 preços em 05/12/2026). Dá para tentar na mão pela aba Actions (campo de redes: atacadao).
- Com o repositório público (minutos grátis ilimitados), a coleta é ampla: ~250 termos de busca,
  2 páginas por termo e 2.500 produtos do Tenda por noite. Se o repositório voltar a ser privado,
  ela volta sozinha para a versão enxuta (60 termos, 800 do Tenda), para caber nos 2.000 min/mês.
- O banco `precos.db` (SQLite) fica no ramo `dados` e guarda o histórico de preços por dia.
- Também dá para rodar na hora pela aba Actions ("Run workflow").

## Produtos iguais entre mercados

Depois da coleta, `coleta/equivalencia.py` junta o mesmo produto vendido em mercados
diferentes (tabela `equivalencias`, um `grupo` por produto):

1. Mesmo código de barras (Atacadão, Giga, Sam's, Savegnago e Pague Menos) -> certeza.
2. Sem código de barras (Tenda): mesmo tamanho, mesma marca, mesmas variações
   (integral, extraforte, formato do macarrão...) e nomes parecidos (nota >= 0,75).
   O par precisa ser a melhor escolha dos dois lados, e um grupo nunca junta
   dois produtos do mesmo mercado por nome.

Rodar localmente:

```
python3 -m coleta.rodar precos.db                 # todos
python3 -m coleta.rodar teste.db --so giga --limite 20
python3 -m coleta.equivalencia precos.db           # produtos iguais
python3 -m unittest discover -s testes -t .       # testes
```
