// Redes que só vendem para quem paga assinatura (ex.: Sam's Club).
import type { Loja } from '../dados/tipos.ts';

export const REDES_ASSINATURA: Record<string, string> = { sams: "Sam's Club" };

export const soParaSocios = (l: Pick<Loja, 'rede'>) => l.rede in REDES_ASSINATURA;

/** Lojas que ficam de fora porque a pessoa não é sócia da rede. */
export function semAcesso(lojas: Loja[], socios: string[]): string[] {
  return lojas.filter((l) => soParaSocios(l) && !socios.includes(l.rede)).map((l) => l.id);
}
