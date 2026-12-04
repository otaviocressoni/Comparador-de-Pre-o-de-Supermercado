// Botão "Preço errado?": abre o e-mail do celular já preenchido (grátis, sem servidor).
import type { Produto } from './comparar.ts';

export const EMAIL_AVISOS = 'otavioagostini@yahoo.com.br';

export function linkPrecoErrado(p: Produto, precoMostrado: number, nomeRede: string, atualizadoEm?: string): string {
  const preco = precoMostrado.toFixed(2).replace('.', ',');
  const assunto = `Preço errado no Cotei: ${p.nome}`;
  const corpo = [
    'Olá! Encontrei um preço diferente no mercado.',
    '',
    `Produto: ${p.nome}`,
    `Mercado: ${nomeRede}`,
    `Preço no app: R$ ${preco}`,
    atualizadoEm ? `Preço coletado em: ${atualizadoEm}` : null,
    '',
    'Preço que vi (e em qual loja): ',
  ].filter((l) => l !== null).join('\n');
  return `mailto:${EMAIL_AVISOS}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
}
