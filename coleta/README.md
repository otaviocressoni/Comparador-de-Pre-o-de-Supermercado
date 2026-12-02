# Coleta automática de preços

Robôs que buscam preços em sites públicos de mercados, sem serviços pagos.
Respeitam o robots.txt de cada site e fazem pausas entre pedidos.

| Rede | Fonte | Região do preço |
|---|---|---|
| Tenda | lista pública de produtos + página de cada produto (1.500 por noite, em rodízio) | padrão do site |
| Atacadão | busca pública da loja online, ~60 termos de mercado | Campinas (Jd. Yeda, Dom Pedro, Dunlop) |
| Giga | busca pública da loja online, ~60 termos de mercado | Campinas se o site informar; senão padrão do site |
| Assaí, Max | só encartes ou app | fora por enquanto |

## Como roda

- Todo dia às 03:00 (Brasília), o GitHub roda `.github/workflows/coleta-diaria.yml`.
- O banco `precos.db` (SQLite) fica no ramo `dados` e guarda o histórico de preços por dia.
- Também dá para rodar na hora pela aba Actions ("Run workflow").

Rodar localmente:

```
python3 -m coleta.rodar precos.db                 # todos
python3 -m coleta.rodar teste.db --so giga --limite 20
python3 -m unittest discover -s testes -t .       # testes
```
