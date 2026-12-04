// Cores: visual "Branco e verde" escolhido pelo Otavio em 04/12/2026.
export const cor = {
  verde: '#166534',
  verdeEscuro: '#14532D',
  verdeClaro: '#F0FDF4',
  verdeBorda: '#BBF7D0',
  verdeTexto: '#DCFCE7',
  fundo: '#F9FAFB',
  cartao: '#FFFFFF',
  texto: '#111827',
  suave: '#6B7280',
  borda: '#E5E7EB',
  linha: '#E5E7EB',
  divisor: '#F1F2F4',
  cinza: '#F3F4F6',
  avisoFundo: '#FFFBEB',
  avisoBorda: '#FDE68A',
  avisoTexto: '#92400E',
  online: '#FEF3C7',
  vermelho: '#B91C1C',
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
