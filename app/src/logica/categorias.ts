// Categorias da lista (seções do mercado) e produtos básicos sugeridos.
import { normalizar } from './texto.ts';

export interface Categoria { id: string; nome: string; icone: string; sugestoes: string[]; outras?: string[] }

export const CATEGORIAS: Categoria[] = [
  {
    id: 'mercearia', nome: 'Mercearia', icone: '🍚',
    sugestoes: ['Arroz', 'Feijão', 'Açúcar', 'Sal', 'Óleo', 'Café', 'Macarrão', 'Farinha de trigo', 'Molho de tomate', 'Azeite', 'Achocolatado', 'Biscoito'],
    outras: ['farinha', 'fuba', 'aveia', 'milho', 'ervilha', 'atum', 'sardinha', 'maionese', 'ketchup', 'vinagre', 'tempero', 'cha', 'bolacha', 'granola', 'massa', 'lentilha', 'grao de bico', 'polvilho', 'gelatina', 'cafe'],
  },
  {
    id: 'laticinios', nome: 'Laticínios e frios', icone: '🥛',
    sugestoes: ['Leite', 'Manteiga', 'Margarina', 'Queijo muçarela', 'Requeijão', 'Iogurte', 'Creme de leite', 'Leite condensado', 'Presunto'],
    outras: ['queijo', 'mussarela', 'mortadela', 'peito de peru', 'salame', 'nata'],
  },
  {
    id: 'carnes', nome: 'Carnes e ovos', icone: '🥩',
    sugestoes: ['Ovos', 'Frango', 'Carne moída', 'Linguiça', 'Salsicha', 'Bife', 'Costela'],
    outras: ['carne', 'peito de frango', 'coxa', 'sobrecoxa', 'file', 'patinho', 'acem', 'alcatra', 'picanha', 'contrafile', 'bacon', 'peixe', 'tilapia', 'porco', 'lombo', 'hamburguer', 'ovo'],
  },
  {
    id: 'hortifruti', nome: 'Hortifrúti', icone: '🍌',
    sugestoes: ['Banana', 'Tomate', 'Batata', 'Cebola', 'Alho', 'Maçã', 'Laranja', 'Cenoura', 'Alface', 'Limão'],
    outras: ['mamao', 'abacaxi', 'melancia', 'uva', 'pera', 'abobrinha', 'chuchu', 'mandioca', 'pimentao', 'brocolis', 'couve', 'repolho', 'beterraba', 'manga', 'morango'],
  },
  {
    id: 'padaria', nome: 'Padaria', icone: '🍞',
    sugestoes: ['Pão de forma', 'Bisnaguinha', 'Torrada', 'Bolo'],
    outras: ['pao'],
  },
  {
    id: 'bebidas', nome: 'Bebidas', icone: '🥤',
    sugestoes: ['Água mineral', 'Refrigerante', 'Suco', 'Cerveja'],
    outras: ['agua', 'coca', 'guarana', 'vinho', 'energetico', 'cha gelado'],
  },
  {
    id: 'limpeza', nome: 'Limpeza', icone: '🧼',
    sugestoes: ['Sabão em pó', 'Detergente', 'Água sanitária', 'Amaciante', 'Desinfetante', 'Esponja', 'Papel toalha', 'Saco de lixo'],
    outras: ['sabao', 'lava roupas', 'multiuso', 'alcool', 'limpador', 'cloro', 'lustra moveis'],
  },
  {
    id: 'higiene', nome: 'Higiene', icone: '🧴',
    sugestoes: ['Papel higiênico', 'Sabonete', 'Pasta de dente', 'Shampoo', 'Condicionador', 'Desodorante', 'Fralda'],
    outras: ['creme dental', 'escova de dente', 'absorvente', 'fio dental', 'cotonete', 'lenco umedecido'],
  },
];

export const OUTROS: Categoria = { id: 'outros', nome: 'Outros', icone: '🛒', sugestoes: [] };

/** Os mais comuns, para a primeira aba de sugestões. */
export const BASICOS = ['Arroz', 'Feijão', 'Açúcar', 'Café', 'Óleo', 'Leite', 'Ovos', 'Macarrão', 'Sal', 'Papel higiênico', 'Sabão em pó', 'Detergente'];

const CHAVES: { chave: string; cat: Categoria }[] = CATEGORIAS.flatMap((cat) =>
  [...cat.sugestoes, ...(cat.outras ?? [])].map((c) => ({ chave: normalizar(c).trim(), cat })),
);

/** Categoria de um item digitado. A palavra-chave mais longa que aparece vence ("creme de leite" > "leite"). */
export function categoriaDe(texto: string): Categoria {
  const t = ` ${normalizar(texto).replace(/\s+/g, ' ').trim()} `;
  let melhor: { chave: string; cat: Categoria } | null = null;
  for (const c of CHAVES) {
    const achou = t.includes(` ${c.chave} `) || t.includes(` ${c.chave}s `);
    if (achou && (!melhor || c.chave.length > melhor.chave.length)) melhor = c;
  }
  return melhor?.cat ?? OUTROS;
}
