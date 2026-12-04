# Cotei (app Android)

App que compara sua lista de compras entre os mercados perto de você.
Feito com Expo (React Native): hoje sai para Android, e o mesmo código serve para iOS depois.

## Como funciona

1. **Lista**: a pessoa escreve a lista (um item por linha, ex.: `2 arroz 5kg`).
2. **De onde você sai**: localização do celular, endereço ou ponto escolhido no mapa (OpenStreetMap,
   grátis; o Leaflet vai embutido em `src/logica/leaflet-embutido.ts`, gerado por `scripts/embutir-leaflet.mjs`),
   e a distância máxima (1 a 10 km).
3. **Resultado**: total por mercado (o mais barato em destaque), abas "Por produto" e "Por mercado",
   e "Como chegar" abre o Google Maps.

Sem login: a lista fica guardada no próprio celular. Dá para salvar até 2 listas com nome.

**Dividir a compra** (`src/logica/dividir.ts`): com "Até 2" ou "Até 3", cada item vai para o mais
barato entre os mercados escolhidos; mostra a economia e os km a mais (caminho em linha reta, na
melhor ordem). Com "Só 1", o app avisa quanto economizaria dividindo.

## De onde vêm os preços

- A coleta noturna (pasta `coleta/`) gera `precos-app.json` no ramo `dados`.
- O app já vem com uma cópia (`assets/dados/precos.json`), então funciona sem internet.
- A coleta também publica o arquivo no repositório público `cotei-precos` (precisa do segredo
  `PRECOS_TOKEN`). O app baixa dali (`URL_PRECOS` em `src/dados/fonte.ts`) ao abrir e guarda no celular.
- As lojas (endereço, posição e horário) ficam em `coleta/lojas.json`.

## Regras da comparação (`src/logica/comparar.ts`)

- Todas as palavras do item precisam aparecer no nome do produto.
- "leite" prefere "Leite Integral" a "Doce de Leite" (o tipo de produto mais direto vence).
- Sem tamanho digitado, usa o tamanho que mais mercados vendem, para comparar igual com igual.
- Em cada mercado, pega o mais barato; usa o preço de atacado quando a quantidade alcança.
- Só entram mercados no raio, com preços e abertos agora.

**Preço errado?** (`src/logica/aviso.ts`): abre o e-mail do celular já preenchido (produto, mercado,
preço no app e data da coleta) para `EMAIL_AVISOS`.

## Comandos

```
npm install
npm test            # testes da comparação
npm run typecheck
npx expo start      # abre no celular com o app Expo Go
```
