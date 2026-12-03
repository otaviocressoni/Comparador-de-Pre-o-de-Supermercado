// Normalização de texto igual à da coleta (coleta/equivalencia.py), para o app e o
// banco falarem a mesma língua.

const TAMANHO = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|mg|ml|l|lt|litros?)\b/;
const QTD = /(?:\bc\/?\s*|com\s+)?(\d+)\s*(?:un|und|unidades?|capsulas?)\b/;
const UNIDADE: Record<string, [string, number]> = {
  kg: ['g', 1000], g: ['g', 1], gr: ['g', 1], mg: ['g', 0.001],
  l: ['ml', 1000], lt: ['ml', 1000], litro: ['ml', 1000], litros: ['ml', 1000], ml: ['ml', 1],
};

/** Palavras que não ajudam a achar o produto. */
const IGNORAR = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'com', 'em', 'a', 'o', 'para', 'c', 'p', 'tipo',
  'pacote', 'pct', 'un', 'und', 'unidade', 'unidades', 'kg', 'g', 'gr', 'ml', 'l', 'lt',
  'litro', 'litros', 'marca',
]);

export function normalizar(texto: string): string {
  const t = (texto || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x00-\x7f]/g, '')
    .toLowerCase()
    .replace(/extra forte/g, 'extraforte')
    .replace(/l'or/g, 'lor');
  return t.replace(/[^a-z0-9.,/ ]+/g, ' ');
}

/** 'arroz 5 kg' -> 'g5000'. Mesma etiqueta que o arquivo de preços traz. */
export function etiquetaTamanho(normalizado: string): string | null {
  const m = TAMANHO.exec(normalizado);
  const q = QTD.exec(normalizado);
  if (!m) return q ? `un${parseInt(q[1], 10)}` : null;
  const [base, fator] = UNIDADE[m[2]];
  const valor = Math.round(parseFloat(m[1].replace(',', '.')) * fator * 10) / 10;
  return `${base}${valor}` + (q ? `x${parseInt(q[1], 10)}` : '');
}

/** Palavras do nome, na ordem, sem tamanho nem palavras vazias. */
export function palavras(normalizado: string): string[] {
  const semTamanho = normalizado
    .replace(new RegExp(QTD.source, 'g'), ' ')
    .replace(new RegExp(TAMANHO.source, 'g'), ' ');
  return semTamanho
    .split(/[ .,/]+/)
    .filter((p) => p && !IGNORAR.has(p) && !/^\d+$/.test(p));
}

export interface ItemLista {
  texto: string;
  quantidade: number;
  palavras: string[];
  tamanho: string | null;
}

/** Lê uma lista digitada: um item por linha (ou separado por vírgula/ponto e vírgula). */
export function lerLista(texto: string): ItemLista[] {
  const itens: ItemLista[] = [];
  for (const bruto of texto.split(/[\n;]+|,(?!\d)/)) {
    let linha = bruto.replace(/^[\s\-*•·]+/, '').trim();
    if (!linha) continue;
    let quantidade = 1;
    const q = /^(\d{1,2})\s*(x|un|und|unid|unidades?|pacotes?|pcts?)?\s+(?=\D)/i.exec(linha);
    if (q && !/^\s*(kg|g|gr|ml|l|lt|litros?)\b/i.test(linha.slice(q[0].length))) {
      quantidade = Math.max(1, parseInt(q[1], 10));
      linha = linha.slice(q[0].length);
    }
    const norm = normalizar(linha);
    const pal = palavras(norm);
    if (pal.length === 0) continue;
    itens.push({ texto: linha, quantidade, palavras: pal, tamanho: etiquetaTamanho(norm) });
  }
  return itens;
}
