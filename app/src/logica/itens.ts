// Editar a lista como itens (somar, tirar, mudar quantidade). A lista continua guardada
// como texto, um item por linha, igual ao que a pessoa escreve.
import { etiquetaTamanho, lerLista, normalizar, palavras, type ItemLista } from './texto.ts';

export function paraTexto(itens: Pick<ItemLista, 'texto' | 'quantidade'>[]): string {
  return itens.map((i) => (i.quantidade > 1 ? `${i.quantidade} ${i.texto}` : i.texto)).join('\n');
}

/** Mesmo item = mesmas palavras e mesmo tamanho. */
export function chave(i: Pick<ItemLista, 'palavras' | 'tamanho'>): string {
  return i.palavras.join(' ') + '|' + (i.tamanho ?? '');
}

/** Põe itens na lista; o que já existe só ganha quantidade. */
export function adicionar(texto: string, novos: string): string {
  const itens = lerLista(texto);
  for (const n of lerLista(novos)) {
    const igual = itens.find((i) => chave(i) === chave(n));
    if (igual) igual.quantidade += n.quantidade;
    else itens.push(n);
  }
  return paraTexto(itens);
}

/** Soma (ou tira) da quantidade; chegando a zero, o item sai da lista. */
export function mudarQuantidade(texto: string, indice: number, delta: number): string {
  const itens = lerLista(texto);
  const i = itens[indice];
  if (!i) return texto;
  i.quantidade += delta;
  return paraTexto(i.quantidade <= 0 ? itens.filter((_, n) => n !== indice) : itens);
}

/** O item é desse tipo? "feijão carioca" é feijão; "creme de leite" não é leite. */
function eDoTipo(i: ItemLista, nome: string): boolean {
  const p = palavras(normalizar(nome));
  return p.length > 0 && p.every((w, n) => i.palavras[n] === w);
}

/** Tira da lista os itens desse tipo (qualquer tamanho ou marca). */
export function remover(texto: string, nome: string): string {
  return paraTexto(lerLista(texto).filter((i) => !eDoTipo(i, nome)));
}

export function temNaLista(itens: ItemLista[], nome: string): boolean {
  return itens.some((i) => eDoTipo(i, nome));
}

/** 'arroz 5kg' -> 'arroz' (o tamanho aparece embaixo, separado). */
export function semTamanho(texto: string): string {
  const t = texto
    .replace(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|mg|ml|l|lt|litros?)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return t || texto;
}

/** 'g5000' -> '5 kg'; null -> 'Qualquer tamanho'. */
export function descreverTamanho(t: string | null): string {
  if (!t) return 'Qualquer tamanho';
  const m = /^(g|ml|un)([\d.]+)(?:x(\d+))?$/.exec(t);
  if (!m) return t;
  const v = Number(m[2]);
  const base = m[1] === 'g' ? (v >= 1000 ? `${v / 1000} kg` : `${v} g`) : m[1] === 'ml' ? (v >= 1000 ? `${v / 1000} L` : `${v} ml`) : `${v} un`;
  return (m[3] ? `${base} com ${m[3]}` : base).replace('.', ',');
}

/** Tamanhos mais vendidos para uma busca (pelos mercados que têm), para escolher com um toque. */
export function tamanhosPara(busca: string, produtos: { rede: string; palavras: string[]; tamanho: string | null }[], max = 4): string[] {
  const q = palavras(normalizar(busca));
  if (!q.length || etiquetaTamanho(normalizar(busca))) return [];
  const bate = (c: string, w: string) => w === c || w === c + 's' || (c.length >= 4 && w.startsWith(c));
  const conta = new Map<string, { redes: Set<string>; n: number }>();
  for (const p of produtos) {
    if (!p.tamanho || p.palavras[0] == null || !bate(q[0], p.palavras[0])) continue;
    if (!q.every((c) => p.palavras.some((w) => bate(c, w)))) continue;
    const s = conta.get(p.tamanho) ?? { redes: new Set(), n: 0 };
    s.redes.add(p.rede);
    s.n++;
    conta.set(p.tamanho, s);
  }
  // Os mais comuns (em mais mercados, depois mais produtos), só na unidade principal (g ou ml).
  const ordem = [...conta.entries()]
    .filter(([t]) => !t.includes('x') && !t.startsWith('un'))
    .sort((a, b) => b[1].redes.size - a[1].redes.size || b[1].n - a[1].n);
  const unidade = ordem[0]?.[0].replace(/[\d.]+$/, '');
  return ordem
    .filter(([t]) => t.replace(/[\d.]+$/, '') === unidade)
    .slice(0, max)
    .map(([t]) => t)
    .sort((a, b) => parseFloat(a.replace(/^\D+/, '')) - parseFloat(b.replace(/^\D+/, '')));
}
