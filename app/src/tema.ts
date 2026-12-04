// Cores e medidas das telas aprovadas (protótipo de 01/12/2026).
export const cor = {
  verde: '#17703F',
  verdeEscuro: '#0F5730',
  verdeClaro: '#E6F2EA',
  verdeTexto: '#D5EBDD',
  fundo: '#F6F7F5',
  cartao: '#FFFFFF',
  texto: '#16201A',
  suave: '#5A665F',
  borda: '#C9D1CB',
  linha: '#DDE2DE',
  divisor: '#EDF0EE',
  cinza: '#E7EBE8',
  avisoFundo: '#FFF6E8',
  avisoBorda: '#F1D9B5',
  avisoTexto: '#8A4300',
  online: '#FDEBD8',
  amarelo: '#FFC53D',
  amareloTexto: '#5A3A00',
  vermelho: '#C0392B',
  verdeCabecalho: '#16753F',
};

/** Cor de fundo do ícone de cada seção da lista. */
export const corCategoria: Record<string, string> = {
  mercearia: '#FFF1D6', laticinios: '#E3EEFF', carnes: '#FFE4E1', hortifruti: '#E5F6E8',
  padaria: '#F8EBDD', bebidas: '#FDE7F3', limpeza: '#E2F7F6', higiene: '#F1E8FF', outros: '#ECEFED',
};

/** Cor de cada rede (selo com as iniciais). */
export const corRede: Record<string, string> = {
  tenda: '#E8590C', giga: '#1D4ED8', atacadao: '#D62828', sams: '#0B3D91',
};

/** Fonte do app inteiro: Outfit (escolhida pelo Otavio em 04/12/2026). O peso vira uma fonte própria. */
export const fontePeso: Record<string, string> = {
  '400': 'Outfit_400Regular',
  '500': 'Outfit_500Medium',
  '600': 'Outfit_600SemiBold',
  '700': 'Outfit_700Bold',
  '800': 'Outfit_800ExtraBold',
};
export const fonte = fontePeso['400'];
export const fonteTitulo = fontePeso['700'];

/** Nome da fonte para um fontWeight ('bold' = 700; sem peso = 400). */
export function fontePara(peso?: string | number): string {
  const p = peso == null || peso === 'normal' ? '400' : peso === 'bold' ? '700' : String(peso);
  return fontePeso[p] ?? (Number(p) > 700 ? fontePeso['800'] : Number(p) < 400 ? fontePeso['400'] : fontePeso['700']);
}
