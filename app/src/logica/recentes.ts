// Mercados recentes: onde a pessoa pediu "Como chegar" (foi) ou que ganharam uma busca (buscou).
export interface Recente { id: string; quando: string; tipo: 'foi' | 'buscou' }

export const MAX_RECENTES = 6;

/** Coloca a loja no topo. "Foi" vale mais que "buscou": uma busca não apaga que a pessoa foi lá. */
export function registrarRecente(lista: Recente[], id: string, tipo: Recente['tipo'], agora = new Date()): Recente[] {
  const antigo = lista.find((r) => r.id === id);
  const novo: Recente = { id, quando: agora.toISOString(), tipo: antigo?.tipo === 'foi' ? 'foi' : tipo };
  return [novo, ...lista.filter((r) => r.id !== id)].slice(0, MAX_RECENTES);
}

/** "hoje", "ontem", "há 3 dias", "em 12/11". */
export function haQuantoTempo(iso: string, agora = new Date()): string {
  const dia = (d: Date) => Math.floor((d.getTime() - 3 * 3600e3) / 86400e3); // dia em Brasília
  const d = new Date(iso);
  const dias = dia(agora) - dia(d);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 7) return `há ${dias} dias`;
  const br = new Date(d.getTime() - 3 * 3600e3);
  return `em ${String(br.getUTCDate()).padStart(2, '0')}/${String(br.getUTCMonth() + 1).padStart(2, '0')}`;
}
