import { useMemo } from 'react';
import { Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { s, Text } from '../componentes';
import type { Loja } from '../dados/tipos';
import type { Ponto } from '../logica/local';
import { htmlMapa } from '../logica/mapa';
import { cor } from '../tema';

/** Mapa para escolher o ponto de partida: toque no mapa ou arraste o alfinete. */
export default function MapaPino({ inicio, raioKm, lojas, onEscolher }: {
  inicio: Ponto; raioKm: number; lojas: Loja[]; onEscolher: (p: Ponto) => void;
}) {
  // O HTML só muda quando o raio muda; o ponto escolhido fica no próprio mapa.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => htmlMapa(inicio, raioKm, lojas), [raioKm, lojas]);
  if (Platform.OS === 'web') {
    return <Text style={s.suave}>O mapa aparece no app do celular.</Text>;
  }
  return (
    <View style={{ height: 300, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: cor.linha }}>
      <WebView
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://github.com/otaviocressoni/cotei-precos' }}
        onMessage={(e) => {
          try {
            const p = JSON.parse(e.nativeEvent.data);
            if (typeof p.lat === 'number' && typeof p.lng === 'number') onEscolher({ lat: p.lat, lng: p.lng });
          } catch {}
        }}
        setSupportMultipleWindows={false}
        nestedScrollEnabled
      />
    </View>
  );
}
