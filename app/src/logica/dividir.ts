// Dividir a compra em 2 ou 3 mercados: cada item vai para o mercado mais barato do grupo.
import type { Loja } from '../dados/tipos.ts';
import type { Comparacao, ResultadoLoja } from './comparar.ts';
import { distanciaKm, type Ponto } from './local.ts';

export interface ParteDivisao {
  loja: Loja;
  distanciaKm: number;
  /** Índices dos itens da lista comprados nessa loja. */
  itens: number[];
  subtotal: number;
}

export interface Divisao {
  partes: ParteDivisao[];
  total: number;
  encontrados: number;
  /** Caminho em linha reta: saída → mercados, na melhor ordem. */
  percursoKm: number;
  /** Quanto economiza em relação ao melhor mercado sozinho. */
  economia: number;
  /** Km a mais em relação a ir só ao melhor mercado. */
  kmAMais: number;
}

function combinacoes<T>(lista: T[], k: number): T[][] {
  if (k === 0) return [[]];
  if (lista.length < k) return [];
  const [primeiro, ...resto] = lista;
  return [...combinacoes(resto, k - 1).map((c) => [primeiro, ...c]), ...combinacoes(resto, k)];
}

function permutacoes<T>(lista: T[]): T[][] {
  if (lista.length <= 1) return [lista];
  return lista.flatMap((x, i) => permutacoes([...lista.slice(0, i), ...lista.slice(i + 1)]).map((p) => [x, ...p]));
}

function percurso(origem: Ponto, lojas: Loja[]): number {
  let melhor = Infinity;
  for (const ordem of permutacoes(lojas)) {
    let d = 0;
    let atual = origem;
    for (const l of ordem) {
      d += distanciaKm(atual, l);
      atual = l;
    }
    melhor = Math.min(melhor, d);
  }
  return melhor;
}

function dividirEntre(comp: Comparacao, grupo: ResultadoLoja[]): Omit<Divisao, 'percursoKm' | 'economia' | 'kmAMais'> {
  const partes: ParteDivisao[] = grupo.map((r) => ({ loja: r.loja, distanciaKm: r.distanciaKm, itens: [], subtotal: 0 }));
  let encontrados = 0;
  comp.itens.forEach((r, i) => {
    let melhor: ParteDivisao | null = null;
    let preco = Infinity;
    for (const p of partes) {
      const e = r.porRede[p.loja.rede];
      // empate: fica no mercado que já é o principal (o primeiro do grupo)
      if (e && e.subtotal < preco) {
        melhor = p;
        preco = e.subtotal;
      }
    }
    if (melhor) {
      (melhor as ParteDivisao).itens.push(i);
      (melhor as ParteDivisao).subtotal += preco;
      encontrados++;
    }
  });
  for (const p of partes) p.subtotal = Math.round(p.subtotal * 100) / 100;
  const usadas = partes.filter((p) => p.itens.length > 0);
  const total = Math.round(usadas.reduce((s, p) => s + p.subtotal, 0) * 100) / 100;
  return { partes: usadas, total, encontrados };
}

/**
 * Melhor forma de comprar em até `maxMercados` mercados.
 * Só vale a pena se achar pelo menos os mesmos itens e sair mais barato.
 * Devolve null se dividir não ajuda.
 */
export function melhorDivisao(comp: Comparacao, origem: Ponto, maxMercados: number): Divisao | null {
  const sozinho = comp.lojas[0];
  if (!sozinho || maxMercados < 2) return null;
  // Uma loja por rede (a mais perto): duas lojas da mesma rede têm o mesmo preço.
  const porRede = new Map<string, ResultadoLoja>();
  for (const l of comp.lojas) {
    const atual = porRede.get(l.loja.rede);
    if (!atual || l.distanciaKm < atual.distanciaKm) porRede.set(l.loja.rede, l);
  }
  const candidatas = [...porRede.values()];
  // o melhor mercado sozinho sempre entra primeiro, para empates ficarem com ele
  const principal = porRede.get(sozinho.loja.rede) as ResultadoLoja;
  const outras = candidatas.filter((c) => c !== principal);
  const kmSozinho = sozinho.distanciaKm;

  let melhor: Divisao | null = null;
  for (let k = 2; k <= Math.min(maxMercados, candidatas.length); k++) {
    const grupos = [
      ...combinacoes(outras, k - 1).map((c) => [principal, ...c]),
      ...combinacoes(outras, k),
    ];
    for (const g of grupos) {
      const d = dividirEntre(comp, g);
      if (d.partes.length < 2) continue;
      if (d.encontrados < sozinho.encontrados) continue;
      const percursoKm = percurso(origem, d.partes.map((p) => p.loja));
      const economia = Math.round((sozinho.total - d.total) * 100) / 100;
      const cand: Divisao = { ...d, percursoKm, economia, kmAMais: Math.max(0, percursoKm - kmSozinho) };
      const melhorQue = (a: Divisao, b: Divisao | null) =>
        !b || a.encontrados > b.encontrados || (a.encontrados === b.encontrados && (a.total < b.total - 0.005 ||
          (Math.abs(a.total - b.total) < 0.005 && a.percursoKm < b.percursoKm)));
      if (melhorQue(cand, melhor)) melhor = cand;
    }
  }
  if (!melhor) return null;
  // Dividir só compensa se economiza (ou acha mais itens).
  if (melhor.encontrados === sozinho.encontrados && melhor.economia < 0.01) return null;
  return melhor;
}
