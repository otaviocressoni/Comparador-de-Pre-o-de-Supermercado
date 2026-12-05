// "Quais mercados cotar?": marcar/desmarcar lojas antes da busca, com aba de recentes.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Segmentos, Selo, s, Text } from '../componentes';
import { REDES_ASSINATURA, soParaSocios } from '../logica/socios';
import type { Loja } from '../dados/tipos';
import { km } from '../logica/comparar';
import { abertaAgora, distanciaKm, type Ponto } from '../logica/local';
import { haQuantoTempo, type Recente } from '../logica/recentes';
import { cor } from '../tema';

export default function EscolherMercados({ lojas, origem, raio, excluidas, setExcluidas, socios, setSocios, recentes }: {
  lojas: Loja[]; origem: Ponto | null; raio: number;
  excluidas: string[]; setExcluidas: (ids: string[]) => void;
  socios: string[]; setSocios: (r: string[]) => void; recentes: Recente[];
}) {
  const [aba, setAba] = useState<'raio' | 'recentes'>('raio');
  const dist = (l: Loja) => (origem ? distanciaKm(origem, l) : null);
  const noRaio = lojas
    .map((l) => ({ l, d: dist(l) }))
    .filter((x) => x.d != null && x.d <= raio)
    .sort((a, b) => (a.d as number) - (b.d as number));
  const porId = new Map(lojas.map((l) => [l.id, l]));
  const lista = aba === 'raio'
    ? noRaio.map((x) => ({ ...x, r: undefined as Recente | undefined }))
    : recentes.filter((r) => porId.has(r.id)).map((r) => ({ l: porId.get(r.id) as Loja, d: dist(porId.get(r.id) as Loja), r }));
  const semSocio = (l: Loja) => soParaSocios(l) && !socios.includes(l.rede);
  const marcadas = noRaio.filter((x) => !excluidas.includes(x.l.id) && !semSocio(x.l)).length;
  // Redes de assinatura que aparecem na lista: a pessoa diz se é sócia.
  const redesSocio = [...new Set(lista.map((x) => x.l.rede).filter((r) => r in REDES_ASSINATURA))];

  function alternar(id: string) {
    setExcluidas(excluidas.includes(id) ? excluidas.filter((x) => x !== id) : [...excluidas, id]);
  }
  function soRecentes() {
    const ids = new Set(recentes.map((r) => r.id));
    setExcluidas(lojas.filter((l) => !ids.has(l.id)).map((l) => l.id));
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.rotulo}>Quais mercados cotar?</Text>
        {origem && <Text style={[s.rotulo, { color: cor.verde }]}>{marcadas} de {noRaio.length}</Text>}
      </View>
      <Segmentos
        opcoes={[{ valor: 'raio', texto: 'No raio' }, { valor: 'recentes', texto: 'Recentes' }]}
        valor={aba}
        onChange={setAba}
      />
      {redesSocio.map((r) => {
        const sim = socios.includes(r);
        return (
          <Pressable
            key={r}
            onPress={() => setSocios(sim ? socios.filter((x) => x !== r) : [...socios, r])}
            accessibilityRole="switch"
            accessibilityState={{ checked: sim }}
            style={[s.cartao, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto }}>Sou sócio do {REDES_ASSINATURA[r]}</Text>
              <Text style={s.suave}>
                {sim ? 'As lojas entram na comparação.' : 'Só sócios compram lá, então ficam fora da comparação.'}
              </Text>
            </View>
            <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: sim ? cor.verde : cor.borda, alignItems: sim ? 'flex-end' : 'flex-start' }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' }} />
            </View>
          </Pressable>
        );
      })}
      {!lista.length ? (
        <Text style={s.suave}>
          {aba === 'recentes'
            ? 'Ainda não há mercados recentes. Eles aparecem aqui depois das suas buscas e quando você toca em "Como chegar".'
            : origem ? 'Nenhum mercado com preços nesse raio. Tente uma distância maior.' : 'Escolha o ponto de partida para ver os mercados.'}
        </Text>
      ) : (
        <View style={s.cartao}>
          {lista.map(({ l, d, r }, n) => {
            const bloqueada = semSocio(l);
            const fora = d == null || d > raio || bloqueada;
            const marcada = !excluidas.includes(l.id) && !bloqueada;
            const aberta = abertaAgora(l);
            const detalhes = [
              d != null ? km(d) : null,
              bloqueada ? 'só para sócios' : d == null || d > raio ? `fora dos ${raio} km` : !aberta ? 'fechado agora' : null,
              r ? `${r.tipo === 'foi' ? 'você foi' : 'você buscou'} ${haQuantoTempo(r.quando)}` : null,
            ].filter(Boolean).join(' · ');
            return (
              <Pressable
                key={l.id}
                onPress={() => alternar(l.id)}
                disabled={fora}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: marcada && !fora, disabled: fora }}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14,
                  borderTopWidth: n ? 1 : 0, borderTopColor: cor.divisor, opacity: fora ? 0.55 : 1,
                }}
              >
                <View
                  style={{
                    width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
                    borderColor: marcada && !fora ? cor.verde : cor.borda, backgroundColor: marcada && !fora ? cor.verde : cor.cartao,
                  }}
                >
                  {marcada && !fora && <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700', lineHeight: 17 }}>✓</Text>}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto }}>{l.nome}</Text>
                    {soParaSocios(l) && <Selo texto="Só sócios" tipo="cinza" />}
                  </View>
                  {detalhes ? <Text style={{ fontSize: 12, color: cor.suave }}>{detalhes}</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {aba === 'recentes' && lista.length > 0 && (
          <Pressable onPress={soRecentes} style={[s.botaoSecundario, { flex: 1 }]} accessibilityRole="button">
            <Text style={s.botaoSecundarioTexto}>Cotar só os recentes</Text>
          </Pressable>
        )}
        {excluidas.length > 0 && (
          <Pressable onPress={() => setExcluidas([])} style={[s.botaoSecundario, { flex: 1 }]} accessibilityRole="button">
            <Text style={s.botaoSecundarioTexto}>Marcar todos</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
