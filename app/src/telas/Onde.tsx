import * as Location from 'expo-location';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { Abas, Botao, Faixa, Segmentos, s, type AbaApp, Text, TextInput } from '../componentes';
import type { DadosPrecos } from '../dados/tipos';
import { abertaAgora, distanciaKm, type Ponto } from '../logica/local';
import { CENTRO_CAMPINAS } from '../logica/mapa';
import EscolherMercados from './EscolherMercados';
import MapaPino from './MapaPino';
import { semAcesso } from '../logica/socios';
import type { Recente } from '../logica/recentes';
import { cor } from '../tema';

export interface Origem { tipo: 'gps' | 'endereco' | 'mapa'; ponto: Ponto; rotulo: string }

const RAIOS = [1, 2, 3, 5, 10];

export default function Onde({ dados, origem, setOrigem, raio, setRaio, maxMercados, setMaxMercados, excluidas, setExcluidas, socios, setSocios, recentes, semItens, ir, comparar }: {
  dados: DadosPrecos;
  origem: Origem | null;
  setOrigem: (o: Origem) => void;
  raio: number;
  setRaio: (r: number) => void;
  maxMercados: number;
  setMaxMercados: (n: number) => void;
  excluidas: string[];
  socios: string[];
  setSocios: (r: string[]) => void;
  setExcluidas: (ids: string[]) => void;
  recentes: Recente[];
  semItens: boolean;
  ir: (a: AbaApp) => void;
  comparar: () => void;
}) {
  const [aba, setAba] = useState<'gps' | 'endereco' | 'mapa'>(origem?.tipo ?? 'gps');
  const [endereco, setEndereco] = useState(origem?.tipo === 'endereco' ? origem.rotulo : '');
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState('');

  async function usarGps() {
    setErro('');
    setBuscando(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErro('Sem permissão de localização. Você pode digitar um endereço.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setOrigem({ tipo: 'gps', ponto: { lat: pos.coords.latitude, lng: pos.coords.longitude }, rotulo: 'Minha localização' });
    } catch {
      setErro('Não deu para achar sua localização. Tente de novo ou digite um endereço.');
    } finally {
      setBuscando(false);
    }
  }

  async function buscarEndereco() {
    const texto = endereco.trim();
    if (!texto) return;
    setErro('');
    setBuscando(true);
    try {
      const busca = /campinas/i.test(texto) ? texto : `${texto}, Campinas - SP`;
      const [r] = await Location.geocodeAsync(busca);
      if (!r) setErro('Endereço não encontrado. Tente com rua e bairro, ou o CEP.');
      else setOrigem({ tipo: 'endereco', ponto: { lat: r.latitude, lng: r.longitude }, rotulo: texto });
    } catch {
      setErro('Não deu para buscar o endereço agora. Verifique a internet.');
    } finally {
      setBuscando(false);
    }
  }

  const lojas = origem
    ? dados.lojas.filter((l) => distanciaKm(origem.ponto, l) <= raio)
    : [];
  const bloqueadas = semAcesso(dados.lojas, socios);
  const marcadas = lojas.filter((l) => !excluidas.includes(l.id) && !bloqueadas.includes(l.id));
  const abertas = marcadas.filter((l) => abertaAgora(l)).length;
  const resumo = semItens ? 'Sua lista está vazia' : !origem
    ? 'Escolha o ponto de partida'
    : abertas === 0
      ? !lojas.length ? 'Nenhum mercado com preços no raio'
        : !marcadas.length ? 'Marque pelo menos um mercado' : 'Os mercados marcados estão fechados agora'
      : `${abertas} ${abertas === 1 ? 'mercado aberto' : 'mercados abertos'} com preços no raio`;

  return (
    <View style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
        <Faixa titulo="De onde você sai" sub="Escolha o ponto de partida, a distância e os mercados" />
        <View style={{ gap: 8 }}>
          <Text style={s.rotulo}>Ponto de partida</Text>
          <Segmentos
            opcoes={[{ valor: 'gps', texto: 'Meu local' }, { valor: 'endereco', texto: 'Endereço' }, { valor: 'mapa', texto: 'No mapa' }]}
            valor={aba}
            onChange={(v) => { setAba(v); setErro(''); }}
          />
          {aba === 'gps' ? (
            <Pressable onPress={usarGps} style={s.botaoSecundario} accessibilityRole="button">
              <Text style={s.botaoSecundarioTexto}>
                {origem?.tipo === 'gps' ? 'Localização encontrada ✓  (atualizar)' : 'Usar minha localização'}
              </Text>
            </Pressable>
          ) : aba === 'mapa' ? (
            <>
              <MapaPino
                inicio={origem?.ponto ?? CENTRO_CAMPINAS}
                raioKm={raio}
                lojas={dados.lojas}
                onEscolher={(p) => setOrigem({ tipo: 'mapa', ponto: p, rotulo: 'Ponto escolhido no mapa' })}
              />
              <Text style={s.suave}>Toque no mapa ou arraste o alfinete até o ponto de partida.</Text>
            </>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                accessibilityLabel="Endereço de partida"
                value={endereco}
                onChangeText={setEndereco}
                onSubmitEditing={buscarEndereco}
                returnKeyType="search"
                placeholder="Rua, bairro ou CEP"
                placeholderTextColor="#8A958E"
                style={[s.entrada, { flex: 1 }]}
              />
              <Pressable onPress={buscarEndereco} style={s.botaoSecundario} accessibilityRole="button">
                <Text style={s.botaoSecundarioTexto}>Buscar</Text>
              </Pressable>
            </View>
          )}
          {buscando && <ActivityIndicator color={cor.verde} />}
          {origem && !buscando && (
            <Text style={s.suave}>Saindo de: {origem.rotulo}</Text>
          )}
          {erro ? <Text style={{ fontSize: 13, color: cor.avisoTexto }}>{erro}</Text> : null}
        </View>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={s.rotulo}>Distância máxima</Text>
            <Text style={[s.rotulo, { color: cor.verde, fontWeight: '700' }]}>{raio} km</Text>
          </View>
          <Segmentos
            opcoes={RAIOS.map((r) => ({ valor: r, texto: `${r} km` }))}
            valor={raio}
            onChange={setRaio}
            rotulo={(r) => `${r} quilômetros`}
          />
        </View>
        <EscolherMercados
          lojas={dados.lojas}
          origem={origem?.ponto ?? null}
          raio={raio}
          excluidas={excluidas}
          socios={socios}
          setSocios={setSocios}
          setExcluidas={setExcluidas}
          recentes={recentes}
        />
        <View style={{ gap: 8 }}>
          <Text style={s.rotulo}>Em quantos mercados quer comprar?</Text>
          <Segmentos
            opcoes={[{ valor: 1, texto: 'Só 1' }, { valor: 2, texto: 'Até 2' }, { valor: 3, texto: 'Até 3' }]}
            valor={maxMercados}
            onChange={setMaxMercados}
          />
          <Text style={s.suave}>Mesmo comprando em 1, mostramos quanto você economizaria dividindo.</Text>
        </View>
        <Text style={s.suave}>Só mostramos mercados que têm preços no Cotei e estão abertos agora.</Text>
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: 10 }]}>
        <Botao texto="Comparar preços" sub={resumo} onPress={comparar} desativado={!origem || abertas === 0 || semItens} />
      </View>
      <Abas atual="onde" ir={ir} />
    </View>
  );
}

