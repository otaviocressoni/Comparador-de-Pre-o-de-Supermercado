import type { Horario, Loja } from '../dados/tipos.ts';

export interface Ponto { lat: number; lng: number }

/** Distância em linha reta, em km. */
export function distanciaKm(a: Ponto, b: Ponto): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function minutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** A loja está aberta nesse momento? Usa o horário de Brasília (Campinas). */
export function abertaAgora(loja: Loja, quando: Date = new Date()): boolean {
  // Campinas: UTC-3 o ano todo (sem horário de verão desde 2019).
  const local = new Date(quando.getTime() - 3 * 60 * 60 * 1000);
  const h: Horario = loja.horarios[local.getUTCDay()];
  if (!h) return false;
  const agora = local.getUTCHours() * 60 + local.getUTCMinutes();
  return agora >= minutos(h[0]) && agora < minutos(h[1]);
}

export function linkComoChegar(loja: Loja): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${loja.lat},${loja.lng}`;
}
