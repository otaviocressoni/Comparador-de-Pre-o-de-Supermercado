// Formato do arquivo de preços gerado por coleta/exportar_app.py.

export type Horario = [string, string] | null;

export interface Loja {
  id: string;
  rede: string;
  nome: string;
  endereco: string;
  lat: number;
  lng: number;
  /** Um por dia da semana, 0 = domingo. */
  horarios: Horario[];
  conferir?: string[];
}

/** [rede, nome, preço, preço atacado, qtd atacado, só online (0/1), grupo, tamanho] */
export type ProdutoBruto = [number, string, number, number | null, number | null, number, number | null, string | null];

export interface DadosPrecos {
  versao: number;
  gerado_em: string;
  redes: string[];
  atualizado_em: Record<string, string>;
  lojas: Loja[];
  produtos: ProdutoBruto[];
}

export const NOME_REDE: Record<string, string> = {
  tenda: 'Tenda Atacado',
  giga: 'Giga Atacado',
  atacadao: 'Atacadão',
  sams: "Sam's Club",
  savegnago: 'Savegnago',
  paguemenos: 'Pague Menos',
};
