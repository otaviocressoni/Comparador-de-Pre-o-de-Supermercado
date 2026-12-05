// Testes da lógica de comparação. Rodar: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { acharItem, comparar, prepararProdutos } from '../src/logica/comparar.ts';
import { abertaAgora, distanciaKm } from '../src/logica/local.ts';
import { categoriaDe } from '../src/logica/categorias.ts';
import { adicionar, descreverTamanho, semTamanho, mudarQuantidade, remover, tamanhosPara, temNaLista } from '../src/logica/itens.ts';
import { semAcesso, soParaSocios } from '../src/logica/socios.ts';
import { haQuantoTempo, MAX_RECENTES, registrarRecente } from '../src/logica/recentes.ts';
import { etiquetaTamanho, lerLista, normalizar } from '../src/logica/texto.ts';
import type { DadosPrecos, Loja } from '../src/dados/tipos.ts';

const sempre: [string, string][] = Array(7).fill(['00:00', '23:59']);
const lojaA: Loja = { id: 'a', rede: 'tenda', nome: 'A', endereco: '', lat: -22.9, lng: -47.06, horarios: sempre };
const lojaB: Loja = { id: 'b', rede: 'giga', nome: 'B', endereco: '', lat: -22.92, lng: -47.06, horarios: sempre };
const dados: DadosPrecos = {
  versao: 1, gerado_em: '', redes: ['tenda', 'giga'], atualizado_em: {}, lojas: [lojaA, lojaB],
  produtos: [
    [0, 'Arroz Branco Tipo 1 Camil 5kg', 24.5, 23.0, 3, 0, 1, 'g5000'],
    [0, 'Arroz Integral Camil 1kg', 8.0, null, null, 0, 2, 'g1000'],
    [1, 'Arroz Tipo 1 Camil 5 Kg', 25.9, null, null, 0, 1, 'g5000'],
    [1, 'Arroz Prato Fino 5kg', 22.0, null, null, 0, 3, 'g5000'],
    [0, 'Leite Integral Italac 1L', 5.49, null, null, 0, 4, 'ml1000'],
    [1, 'Doce de Leite Moça 395g', 9.9, null, null, 0, 5, 'g395'],
    [1, 'Leite Integral Piracanjuba 1L', 5.29, null, null, 0, 6, 'ml1000'],
    [0, 'Café Pilão 500g', 19.9, null, null, 1, 7, 'g500'],
  ],
};
const produtos = prepararProdutos(dados);

test('lê a lista com quantidades e tamanhos', () => {
  const l = lerLista('2 arroz 5kg\n- leite\ncafé pilão, 3x sabão em pó');
  assert.deepEqual(l.map((i) => [i.quantidade, i.palavras.join(' '), i.tamanho]), [
    [2, 'arroz', 'g5000'], [1, 'leite', null], [1, 'cafe pilao', null], [3, 'sabao po', null],
  ]);
  assert.equal(lerLista('1 kg feijão')[0].quantidade, 1);
});

test('etiqueta de tamanho igual à da coleta', () => {
  assert.equal(etiquetaTamanho(normalizar('Leite 1L')), 'ml1000');
  assert.equal(etiquetaTamanho(normalizar('Arroz 5 Kg')), 'g5000');
  assert.equal(etiquetaTamanho(normalizar('Café 0,5kg')), 'g500');
});

test('pega o mais barato de cada mercado no mesmo tamanho', () => {
  const r = acharItem(lerLista('arroz')[0], produtos, ['tenda', 'giga']);
  assert.equal(r.porRede.tenda?.produto.nome, 'Arroz Branco Tipo 1 Camil 5kg');
  assert.equal(r.porRede.giga?.produto.nome, 'Arroz Prato Fino 5kg');
});

test('"leite" não vira "doce de leite"', () => {
  const r = acharItem(lerLista('leite')[0], produtos, ['tenda', 'giga']);
  assert.equal(r.porRede.giga?.produto.nome, 'Leite Integral Piracanjuba 1L');
});

test('preço de atacado quando leva a quantidade mínima', () => {
  const r = acharItem(lerLista('3 arroz camil 5kg')[0], produtos, ['tenda', 'giga']);
  assert.equal(r.porRede.tenda?.subtotal, 69);
  assert.equal(r.porRede.tenda?.atacado, true);
  assert.equal(r.mesmoProduto, true);
});

test('preço só online fica fora da compra na loja', () => {
  const r = acharItem(lerLista('café pilão')[0], produtos, ['tenda'], 'loja');
  assert.equal(r.porRede.tenda, null);
  assert.ok(acharItem(lerLista('café pilão')[0], produtos, ['tenda'], 'online').porRede.tenda);
});

test('ordena mercados: mais itens achados, depois menor total', () => {
  const c = comparar(lerLista('arroz\nleite'), dados, produtos, { lat: -22.91, lng: -47.06 }, 5);
  assert.deepEqual(c.lojas.map((l) => [l.loja.id, l.total]), [['b', 27.29], ['a', 29.99]]);
});

test('raio e horário', () => {
  assert.ok(Math.abs(distanciaKm({ lat: -22.9, lng: -47.06 }, { lat: -22.92, lng: -47.06 }) - 2.22) < 0.01);
  const c = comparar(lerLista('arroz'), dados, produtos, { lat: -22.9, lng: -47.06 }, 1);
  assert.deepEqual(c.lojas.map((l) => l.loja.id), ['a']);
  const domingo = { ...lojaA, horarios: [null, ...sempre.slice(1)] };
  assert.equal(abertaAgora(domingo, new Date('2026-12-06T15:00:00Z')), false);
  assert.equal(abertaAgora(domingo, new Date('2026-12-07T15:00:00Z')), true);
});

test('funciona com o arquivo de preços real', () => {
  const real: DadosPrecos = JSON.parse(readFileSync(new URL('../assets/dados/precos.json', import.meta.url), 'utf8'));
  const ps = prepararProdutos(real);
  for (const t of ['arroz 5kg', 'feijão', 'café', 'leite', 'açúcar']) {
    const r = acharItem(lerLista(t)[0], ps, real.redes);
    assert.ok(Object.values(r.porRede).some(Boolean), `nada para ${t}`);
  }
});

test('dividir a compra pega o mais barato de cada item entre 2 mercados', async () => {
  const { melhorDivisao } = await import('../src/logica/dividir.ts');
  const origem = { lat: -22.91, lng: -47.06 };
  const c = comparar(lerLista('arroz\nleite'), dados, produtos, origem, 5);
  // Giga: arroz 22,00 + leite 5,29 = 27,29 (melhor sozinho). Tenda: arroz 24,50, leite 5,49.
  assert.equal(melhorDivisao(c, origem, 2), null, 'Giga já é o mais barato nos dois itens');
  const c2 = comparar(lerLista('arroz camil 5kg\nleite'), dados, produtos, origem, 5);
  // Tenda arroz Camil 24,50 < Giga 25,90; Giga leite 5,29 < Tenda 5,49
  const d = melhorDivisao(c2, origem, 3);
  assert.ok(d);
  assert.equal(d.partes.length, 2);
  assert.equal(d.total, 29.79);
  assert.equal(d.economia, 0.2);
  assert.equal(melhorDivisao(c2, origem, 1), null);
});

test('listas salvas: até 2, mesmo nome atualiza, terceira precisa substituir', async () => {
  const { salvarLista } = await import('../src/logica/listas.ts');
  let l = salvarLista([], { nome: 'Mês', texto: 'arroz' })!;
  l = salvarLista(l, { nome: 'Semana', texto: 'pão' })!;
  assert.equal(l.length, 2);
  assert.equal(salvarLista(l, { nome: 'Festa', texto: 'carvão' }), null);
  assert.deepEqual(salvarLista(l, { nome: 'Festa', texto: 'carvão' }, 'Semana')!.map((x) => x.nome), ['Mês', 'Festa']);
  assert.equal(salvarLista(l, { nome: 'mês', texto: 'feijão' })![0].texto, 'feijão');
});

test('link de preço errado vem preenchido', async () => {
  const { linkPrecoErrado } = await import('../src/logica/aviso.ts');
  const url = linkPrecoErrado(produtos[0], 24.5, 'Tenda Atacado', '2026-12-03T10:00:00+00:00');
  assert.ok(url.startsWith('mailto:otavioagostini@yahoo.com.br?subject='));
  const corpo = decodeURIComponent(url.split('&body=')[1]);
  assert.match(corpo, /Produto: Arroz Branco Tipo 1 Camil 5kg/);
  assert.match(corpo, /Preço no app: R\$ 24,50/);
});

test('mapa: página tem o Leaflet embutido e os dados do ponto', async () => {
  const { htmlMapa } = await import('../src/logica/mapa.ts');
  const h = htmlMapa({ lat: -22.9, lng: -47.06 }, 5, [lojaA]);
  assert.ok(!/<script src=/.test(h), 'não depende de script externo');
  assert.match(h, /"raio":5000/);
  assert.match(h, /tile\.openstreetmap\.org/);
});

test('mercados desmarcados ficam fora da comparação', () => {
  const centro = { lat: -22.91, lng: -47.06 };
  const r = comparar(lerLista('arroz 5kg'), dados, produtos, centro, 10, { excluir: ['a'] });
  assert.deepEqual(r.lojas.map((l) => l.loja.id), ['b']);
  assert.equal(r.itens[0].porRede.tenda, undefined);
});

test('recentes: mais novo no topo, sem repetir, "foi" não vira "buscou"', () => {
  let l = registrarRecente([], 'a', 'foi', new Date('2026-12-01T12:00:00Z'));
  l = registrarRecente(l, 'b', 'buscou', new Date('2026-12-02T12:00:00Z'));
  l = registrarRecente(l, 'a', 'buscou', new Date('2026-12-03T12:00:00Z'));
  assert.deepEqual(l.map((r) => [r.id, r.tipo]), [['a', 'foi'], ['b', 'buscou']]);
  for (let i = 0; i < 10; i++) l = registrarRecente(l, `x${i}`, 'buscou');
  assert.equal(l.length, MAX_RECENTES);
  const agora = new Date('2026-12-04T15:00:00Z');
  assert.equal(haQuantoTempo('2026-12-04T11:00:00Z', agora), 'hoje');
  assert.equal(haQuantoTempo('2026-12-03T11:00:00Z', agora), 'ontem');
  assert.equal(haQuantoTempo('2026-11-12T15:00:00Z', agora), 'em 12/11');
});

test('lista como itens: somar, mudar quantidade, remover', () => {
  let t = adicionar('', 'arroz 5kg\nfeijão');
  t = adicionar(t, '2 arroz 5kg');
  assert.equal(t, '3 arroz 5kg\nfeijão');
  t = mudarQuantidade(t, 1, 1);
  assert.equal(t, '3 arroz 5kg\n2 feijão');
  t = mudarQuantidade(t, 1, -2);
  assert.equal(t, '3 arroz 5kg');
  assert.equal(remover('arroz 5kg\nleite', 'Arroz'), 'leite');
  assert.ok(temNaLista(lerLista('2 Feijão carioca'), 'Feijão'));
  assert.ok(!temNaLista(lerLista('creme de leite'), 'Leite'));
  assert.equal(remover('café pilão 500g\nleite', 'Café'), 'leite');
  assert.equal(descreverTamanho('g1600'), '1,6 kg');
  assert.equal(semTamanho('café pilão 500g'), 'café pilão');
  assert.equal(semTamanho('Leite integral 1L'), 'Leite integral');
});

test('categoria de cada item', () => {
  assert.equal(categoriaDe('2 arroz 5kg').id, 'mercearia');
  assert.equal(categoriaDe('creme de leite').id, 'laticinios');
  assert.equal(categoriaDe('leite integral').id, 'laticinios');
  assert.equal(categoriaDe('água sanitária').id, 'limpeza');
  assert.equal(categoriaDe('água mineral 1,5L').id, 'bebidas');
  assert.equal(categoriaDe('papel higiênico').id, 'higiene');
  assert.equal(categoriaDe('bananas').id, 'hortifruti');
  assert.equal(categoriaDe('pilhas').id, 'outros');
});

test('tamanhos sugeridos para uma busca', () => {
  assert.deepEqual(tamanhosPara('arroz', produtos), ['g1000', 'g5000']);
  assert.deepEqual(tamanhosPara('arroz 5kg', produtos), []);
});

test('mercado só para sócios fica de fora para quem não é sócio', () => {
  const sams: Loja = { ...lojaB, id: 's', rede: 'sams' };
  assert.deepEqual(semAcesso([lojaA, sams], []), ['s']);
  assert.deepEqual(semAcesso([lojaA, sams], ['sams']), []);
  assert.ok(soParaSocios(sams) && !soParaSocios(lojaA));
});
