import {
  Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold, useFonts,
} from '@expo-google-fonts/outfit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Linking, View } from 'react-native';
import Abertura from './src/Abertura';
import { atualizar, carregarLocal } from './src/dados/fonte';
import type { DadosPrecos, Loja } from './src/dados/tipos';
import { comparar, prepararProdutos, type Modo } from './src/logica/comparar';
import { melhorDivisao } from './src/logica/dividir';
import type { ListaSalva } from './src/logica/listas';
import { linkComoChegar } from './src/logica/local';
import { semAcesso } from './src/logica/socios';
import { registrarRecente, type Recente } from './src/logica/recentes';
import { lerLista } from './src/logica/texto';
import { cor } from './src/tema';
import Lista, { type Ultima } from './src/telas/Lista';
import Onde, { type Origem } from './src/telas/Onde';
import Resultado from './src/telas/Resultado';
import Sugestoes from './src/telas/Sugestoes';

type Tela = 'lista' | 'sugestoes' | 'onde' | 'resultado';
const CHAVE = 'cotei:estado';
const CHAVE_LISTAS = 'cotei:listas';
const CHAVE_RECENTES = 'cotei:recentes';
const CHAVE_ULTIMA = 'cotei:ultima';

export default function App() {
  const [dados, setDados] = useState<DadosPrecos | null>(null);
  const [tela, setTela] = useState<Tela>('lista');
  const [texto, setTexto] = useState('');
  const [origem, setOrigem] = useState<Origem | null>(null);
  const [raio, setRaio] = useState(5);
  const [maxMercados, setMaxMercados] = useState(1);
  const [listas, setListasEstado] = useState<ListaSalva[]>([]);
  const [modo, setModo] = useState<Modo>('loja');
  const [excluidas, setExcluidas] = useState<string[]>([]);
  /** Redes de assinatura das quais a pessoa é sócia (ex.: 'sams'). */
  const [socios, setSocios] = useState<string[]>([]);
  const [recentes, setRecentesEstado] = useState<Recente[]>([]);
  const [ultima, setUltima] = useState<Ultima | null>(null);
  const [pronto, setPronto] = useState(false);
  /** Mostra a abertura animada (só ao abrir o app). */
  const [abrindo, setAbrindo] = useState(true);
  const [fontes] = useFonts({
    Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold, Outfit_800ExtraBold,
  });

  // Abre com o que está no celular e depois tenta baixar preços novos.
  useEffect(() => {
    (async () => {
      const local = await carregarLocal();
      setDados(local);
      try {
        const salvo = JSON.parse((await AsyncStorage.getItem(CHAVE)) ?? '{}');
        if (typeof salvo.texto === 'string') setTexto(salvo.texto);
        if (salvo.origem) setOrigem(salvo.origem);
        if (typeof salvo.raio === 'number') setRaio(salvo.raio);
        if (typeof salvo.maxMercados === 'number') setMaxMercados(salvo.maxMercados);
        if (Array.isArray(salvo.excluidas)) setExcluidas(salvo.excluidas);
        if (Array.isArray(salvo.socios)) setSocios(salvo.socios);
        const rs = JSON.parse((await AsyncStorage.getItem(CHAVE_RECENTES)) ?? '[]');
        if (Array.isArray(rs)) setRecentesEstado(rs);
        const ul = JSON.parse((await AsyncStorage.getItem(CHAVE_ULTIMA)) ?? 'null');
        if (ul && typeof ul.total === 'number') setUltima(ul);
        const ls = JSON.parse((await AsyncStorage.getItem(CHAVE_LISTAS)) ?? '[]');
        if (Array.isArray(ls)) setListasEstado(ls);
      } catch {}
      setPronto(true);
      const novo = await atualizar(local);
      if (novo) setDados(novo);
    })();
  }, []);

  // Guarda a lista e o local no celular (funciona sem internet na próxima vez).
  useEffect(() => {
    if (pronto) AsyncStorage.setItem(CHAVE, JSON.stringify({ texto, origem, raio, maxMercados, excluidas, socios })).catch(() => {});
  }, [pronto, texto, origem, raio, maxMercados, excluidas, socios]);

  function setListas(l: ListaSalva[]) {
    setListasEstado(l);
    AsyncStorage.setItem(CHAVE_LISTAS, JSON.stringify(l)).catch(() => {});
  }

  function lembrar(loja: Loja, tipo: Recente['tipo']) {
    setRecentesEstado((atual) => {
      const novo = registrarRecente(atual, loja.id, tipo);
      AsyncStorage.setItem(CHAVE_RECENTES, JSON.stringify(novo)).catch(() => {});
      return novo;
    });
  }

  function comoChegar(loja: Loja) {
    lembrar(loja, 'foi');
    Linking.openURL(linkComoChegar(loja)).catch(() => {});
  }

  // Botão "voltar" do Android volta uma tela.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tela === 'resultado') setTela('onde');
      else if (tela === 'onde' || tela === 'sugestoes') setTela('lista');
      else return false;
      return true;
    });
    return () => sub.remove();
  }, [tela]);

  const produtos = useMemo(() => (dados ? prepararProdutos(dados) : []), [dados]);
  const resultado = useMemo(() => {
    if (tela !== 'resultado' || !dados || !origem) return null;
    return comparar(lerLista(texto), dados, produtos, origem.ponto, raio, { modo, excluir: [...excluidas, ...semAcesso(dados.lojas, socios)] });
  }, [tela, dados, produtos, origem, raio, texto, modo, excluidas, socios]);
  // Sempre calcula a divisão em até 3 mercados, para mostrar a economia mesmo escolhendo "Só 1".
  const divisao = useMemo(
    () => (resultado && origem ? melhorDivisao(resultado, origem.ponto, Math.max(maxMercados, 2)) : null),
    [resultado, origem, maxMercados],
  );

  // O mercado que ganhou a busca entra nos recentes.
  const vencedora = resultado?.lojas[0]?.encontrados ? resultado.lojas[0] : null;
  useEffect(() => {
    if (vencedora) lembrar(vencedora.loja, 'buscou');
  }, [vencedora?.loja.id]);
  // E fica guardado como "última cotação" na tela da lista.
  useEffect(() => {
    if (!vencedora || modo !== 'loja') return;
    const u = { loja: vencedora.loja.nome, total: vencedora.total, quando: new Date().toISOString() };
    setUltima(u);
    AsyncStorage.setItem(CHAVE_ULTIMA, JSON.stringify(u)).catch(() => {});
  }, [vencedora?.loja.id, vencedora?.total, modo]);

  const carregado = !!dados && pronto && !!fontes;
  const abertura = abrindo && <Abertura key="abertura" pronto={carregado} aoTerminar={() => setAbrindo(false)} />;

  // Mesmo View raiz nos dois casos (e a abertura com key), para a animação não recomeçar quando o app fica pronto.
  if (!carregado) return <View style={{ flex: 1, backgroundColor: cor.fundo }}>{abertura}</View>;

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <StatusBar style={abrindo ? 'light' : 'dark'} />
      {tela === 'lista' && (
        <Lista
          texto={texto}
          setTexto={setTexto}
          listas={listas}
          setListas={setListas}
          produtos={produtos}
          ultima={ultima}
          ir={setTela}
          comparar={() => setTela('onde')}
        />
      )}
      {tela === 'sugestoes' && (
        <Sugestoes texto={texto} setTexto={setTexto} ir={setTela} comparar={() => setTela('onde')} />
      )}
      {tela === 'onde' && (
        <Onde
          dados={dados}
          origem={origem}
          setOrigem={setOrigem}
          raio={raio}
          setRaio={setRaio}
          maxMercados={maxMercados}
          setMaxMercados={setMaxMercados}
          excluidas={excluidas}
          socios={socios}
          setSocios={setSocios}
          setExcluidas={setExcluidas}
          recentes={recentes}
          semItens={!texto.trim()}
          ir={setTela}
          comparar={() => setTela('resultado')}
        />
      )}
      {tela === 'resultado' && resultado && (
        <Resultado
          dados={dados}
          resultado={resultado}
          divisao={divisao}
          maxMercados={maxMercados}
          modo={modo}
          setModo={setModo}
          comoChegar={comoChegar}
          voltar={() => setTela('onde')}
        />
      )}
      {abertura}
    </View>
  );
}
