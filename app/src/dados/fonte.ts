// De onde vêm os preços: arquivo embutido no app (funciona sem internet) e, quando
// houver endereço público, a versão mais nova baixada e guardada no celular.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DadosPrecos } from './tipos';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const EMBUTIDO: DadosPrecos = require('../../assets/dados/precos.json');

/** Endereço do arquivo de preços atualizado todo dia. Vazio = usa só o embutido. */
export const URL_PRECOS = 'https://raw.githubusercontent.com/otaviocressoni/cotei-precos/main/precos-app.json';
const CHAVE = 'cotei:precos';

function maisNovo(a: DadosPrecos | null, b: DadosPrecos | null): DadosPrecos {
  if (!a) return b ?? EMBUTIDO;
  if (!b) return a;
  return a.gerado_em >= b.gerado_em ? a : b;
}

/** Devolve os melhores dados que já estão no celular (rápido, sem internet). */
export async function carregarLocal(): Promise<DadosPrecos> {
  try {
    const salvo = await AsyncStorage.getItem(CHAVE);
    return maisNovo(salvo ? JSON.parse(salvo) : null, EMBUTIDO);
  } catch {
    return EMBUTIDO;
  }
}

/** Tenta baixar preços novos. Devolve null se não tem internet ou nada mudou. */
export async function atualizar(atual: DadosPrecos): Promise<DadosPrecos | null> {
  if (!URL_PRECOS) return null;
  try {
    const r = await fetch(URL_PRECOS, { headers: { 'Cache-Control': 'no-cache' } });
    if (!r.ok) return null;
    const novo: DadosPrecos = await r.json();
    if (!novo?.produtos?.length || novo.gerado_em <= atual.gerado_em) return null;
    await AsyncStorage.setItem(CHAVE, JSON.stringify(novo));
    return novo;
  } catch {
    return null;
  }
}

/** "hoje às 7h39", "ontem às 8h05" ou "02/12 às 7h00", no horário de Brasília. */
export function quando(iso: string, agora: Date = new Date()): string {
  const brt = (d: Date) => new Date(d.getTime() - 3 * 3600 * 1000);
  const d = brt(new Date(iso));
  const hoje = brt(agora);
  const dia = (x: Date) => x.toISOString().slice(0, 10);
  const ontem = new Date(hoje.getTime() - 24 * 3600 * 1000);
  const hora = `${d.getUTCHours()}h${String(d.getUTCMinutes()).padStart(2, '0')}`;
  if (dia(d) === dia(hoje)) return `hoje às ${hora}`;
  if (dia(d) === dia(ontem)) return `ontem às ${hora}`;
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')} às ${hora}`;
}
