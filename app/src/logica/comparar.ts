// Compara a lista de compras entre os mercados próximos.
import type { DadosPrecos, Loja } from '../dados/tipos.ts';
import { abertaAgora, distanciaKm, type Ponto } from './local.ts';
import { normalizar, palavras, type ItemLista } from './texto.ts';

export interface Produto {
  rede: string;
  nome: string;
  preco: number;
  precoAtacado: number | null;
  qtdAtacado: number | null;
  soOnline: boolean;
  grupo: number | null;
  tamanho: string | null;
  palavras: string[];
}

export interface Escolha {
  produto: Produto;
  precoUnitario: number;
  /** true quando o preço de atacado (levando N unidades) foi usado. */
  atacado: boolean;
  subtotal: number;
}

export interface ResultadoItem {
  item: ItemLista;
  /** Escolha por rede (null = rede não tem esse item). */
  porRede: Record<string, Escolha | null>;
  /** Todas as escolhas são o mesmo produto (mesmo código de barras ou nome equivalente). */
  mesmoProduto: boolean;
}

export interface ResultadoLoja {
  loja: Loja;
  distanciaKm: number;
  total: number;
  encontrados: number;
  faltando: number;
}

export interface Comparacao {
  itens: ResultadoItem[];
  lojas: ResultadoLoja[];
  /** Lojas no raio com preços, mas fechadas agora. */
  fechadas: Loja[];
}

export type Modo = 'loja' | 'online';

export function prepararProdutos(dados: DadosPrecos): Produto[] {
  return dados.produtos.map(([r, nome, preco, pa, qa, online, grupo, tam]) => ({
    rede: dados.redes[r],
    nome,
    preco,
    precoAtacado: pa,
    qtdAtacado: qa,
    soOnline: online === 1,
    grupo,
    tamanho: tam,
    palavras: palavras(normalizar(nome)),
  }));
}

function bate(consulta: string, palavra: string): boolean {
  if (palavra === consulta || palavra === consulta + 's' || consulta === palavra + 's') return true;
  return consulta.length >= 4 && palavra.startsWith(consulta);
}

/** Posição da 1ª palavra buscada no nome, ou -1 se alguma palavra buscada não aparece. */
function posicao(item: ItemLista, p: Produto): number {
  let pos = -1;
  for (let i = 0; i < item.palavras.length; i++) {
    const idx = p.palavras.findIndex((w) => bate(item.palavras[i], w));
    if (idx < 0) return -1;
    if (i === 0) pos = idx;
  }
  return pos;
}

function escolher(item: ItemLista, p: Produto): Escolha {
  const atacado = p.precoAtacado != null && p.qtdAtacado != null && item.quantidade >= p.qtdAtacado;
  const unit = atacado ? (p.precoAtacado as number) : p.preco;
  return { produto: p, precoUnitario: unit, atacado, subtotal: Math.round(unit * item.quantidade * 100) / 100 };
}

/**
 * Para um item da lista, acha o produto mais barato de cada rede.
 * Regras: todas as palavras precisam aparecer; o tipo de produto mais "direto"
 * vence (busca "leite" prefere "Leite Integral" a "Doce de Leite"); sem tamanho
 * digitado, usa o tamanho que mais redes vendem, para comparar igual com igual.
 */
export function acharItem(item: ItemLista, produtos: Produto[], redes: string[], modo: Modo = 'loja'): ResultadoItem {
  let cand: { p: Produto; pos: number }[] = [];
  for (const p of produtos) {
    if (!redes.includes(p.rede)) continue;
    if (modo === 'loja' && p.soOnline) continue;
    if (item.tamanho && p.tamanho !== item.tamanho) continue;
    const pos = posicao(item, p);
    if (pos >= 0) cand.push({ p, pos });
  }
  if (cand.length) {
    const menor = Math.min(...cand.map((c) => c.pos));
    cand = cand.filter((c) => c.pos === menor);
  }
  if (!item.tamanho && cand.length) {
    const porTam = new Map<string, { redes: Set<string>; n: number }>();
    for (const { p } of cand) {
      const k = p.tamanho ?? '';
      const e = porTam.get(k) ?? { redes: new Set(), n: 0 };
      e.redes.add(p.rede);
      e.n++;
      porTam.set(k, e);
    }
    const [melhor] = [...porTam.entries()].sort(
      (a, b) => b[1].redes.size - a[1].redes.size || b[1].n - a[1].n || (a[0] === '' ? 1 : 0) - (b[0] === '' ? 1 : 0),
    )[0];
    cand = cand.filter((c) => (c.p.tamanho ?? '') === melhor);
  }
  const porRede: Record<string, Escolha | null> = {};
  for (const r of redes) porRede[r] = null;
  for (const { p } of cand) {
    const e = escolher(item, p);
    const atual = porRede[p.rede];
    if (!atual || e.subtotal < atual.subtotal) porRede[p.rede] = e;
  }
  const escolhidas = Object.values(porRede).filter((e): e is Escolha => e != null);
  const grupos = new Set(escolhidas.map((e) => e.produto.grupo));
  const mesmoProduto = escolhidas.length > 1 && grupos.size === 1 && !grupos.has(null);
  return { item, porRede, mesmoProduto };
}

export function comparar(
  itens: ItemLista[],
  dados: DadosPrecos,
  produtos: Produto[],
  centro: Ponto,
  raioKm: number,
  opcoes: { modo?: Modo; agora?: Date; excluir?: string[] } = {},
): Comparacao {
  const noRaio = dados.lojas
    .filter((l) => dados.redes.includes(l.rede) && !opcoes.excluir?.includes(l.id))
    .map((loja) => ({ loja, distanciaKm: distanciaKm(centro, loja) }))
    .filter((x) => x.distanciaKm <= raioKm);
  const abertas = noRaio.filter((x) => abertaAgora(x.loja, opcoes.agora));
  const fechadas = noRaio.filter((x) => !abertas.includes(x)).map((x) => x.loja);
  const redes = [...new Set(abertas.map((x) => x.loja.rede))];

  const resultados = itens.map((i) => acharItem(i, produtos, redes, opcoes.modo));
  const lojas: ResultadoLoja[] = abertas.map(({ loja, distanciaKm: d }) => {
    let total = 0;
    let encontrados = 0;
    for (const r of resultados) {
      const e = r.porRede[loja.rede];
      if (e) {
        total += e.subtotal;
        encontrados++;
      }
    }
    return { loja, distanciaKm: d, total: Math.round(total * 100) / 100, encontrados, faltando: itens.length - encontrados };
  });
  lojas.sort((a, b) => b.encontrados - a.encontrados || a.total - b.total || a.distanciaKm - b.distanciaKm);
  return { itens: resultados, lojas, fechadas };
}

export function reais(v: number): string {
  return 'R$ ' + v.toFixed(2).replace('.', ',');
}

export function km(v: number): string {
  return (v < 10 ? v.toFixed(1) : Math.round(v).toString()).replace('.', ',') + ' km';
}
