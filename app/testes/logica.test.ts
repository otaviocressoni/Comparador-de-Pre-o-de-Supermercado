// Testes da lógica de comparação. Rodar: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { acharItem, comparar, prepararProdutos } from '../src/logica/comparar.ts';
import { abertaAgora, distanciaKm } from '../src/logica/local.ts';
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
