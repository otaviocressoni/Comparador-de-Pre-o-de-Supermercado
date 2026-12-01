# Coleta automática de preços

Protótipos que buscam preços em sites públicos de mercados, sem serviços pagos.
Respeitam o robots.txt de cada site e fazem pausas entre requisições.

| Rede | Fonte | Situação |
|---|---|---|
| Tenda | sitemap de produtos + página de cada produto | funciona (100/100 na amostra); preço padrão do site, sem CEP |
| Atacadão | busca pública da loja online, com a região do CEP | funciona com preço de Campinas e código de barras; site limita a velocidade |
| Assaí | só encarte em imagem, com bloqueio anti-robô | fora por enquanto |

Uso:

```
python3 coleta/coletor_tenda.py 100 precos_tenda.csv
python3 coleta/coletor_atacadao.py 13010000 precos_atacadao.csv
```
