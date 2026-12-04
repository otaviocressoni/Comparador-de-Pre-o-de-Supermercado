import { Fredoka_600SemiBold, useFonts } from '@expo-google-fonts/fredoka';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { atualizar, carregarLocal } from './src/dados/fonte';
import type { DadosPrecos } from './src/dados/tipos';
import { comparar, prepararProdutos, type Modo } from './src/logica/comparar';
import { melhorDivisao } from './src/logica/dividir';
import type { ListaSalva } from './src/logica/listas';
import { lerLista } from './src/logica/texto';
import { cor } from './src/tema';
import Lista from './src/telas/Lista';
import Onde, { type Origem } from './src/telas/Onde';
import Resultado from './src/telas/Resultado';

type Tela = 'lista' | 'onde' | 'resultado';
const CHAVE = 'cotei:estado';
const CHAVE_LISTAS = 'cotei:listas';

export default function App() {
  const [dados, setDados] = useState<DadosPrecos | null>(null);
  const [tela, setTela] = useState<Tela>('lista');
  const [texto, setTexto] = useState('');
  const [origem, setOrigem] = useState<Origem | null>(null);
  const [raio, setRaio] = useState(5);
  const [maxMercados, setMaxMercados] = useState(1);
  const [listas, setListasEstado] = useState<ListaSalva[]>([]);
  const [modo, setModo] = useState<Modo>('loja');
  const [pronto, setPronto] = useState(false);
  const [fontes] = useFonts({ Fredoka_600SemiBold });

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
    if (pronto) AsyncStorage.setItem(CHAVE, JSON.stringify({ texto, origem, raio, maxMercados })).catch(() => {});
  }, [pronto, texto, origem, raio, maxMercados]);

  function setListas(l: ListaSalva[]) {
    setListasEstado(l);
    AsyncStorage.setItem(CHAVE_LISTAS, JSON.stringify(l)).catch(() => {});
  }

  // Botão "voltar" do Android volta uma tela.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tela === 'resultado') setTela('onde');
      else if (tela === 'onde') setTela('lista');
      else return false;
      return true;
    });
    return () => sub.remove();
  }, [tela]);

  const produtos = useMemo(() => (dados ? prepararProdutos(dados) : []), [dados]);
  const resultado = useMemo(() => {
    if (tela !== 'resultado' || !dados || !origem) return null;
    return comparar(lerLista(texto), dados, produtos, origem.ponto, raio, { modo });
  }, [tela, dados, produtos, origem, raio, texto, modo]);
  // Sempre calcula a divisão em até 3 mercados, para mostrar a economia mesmo escolhendo "Só 1".
  const divisao = useMemo(
    () => (resultado && origem ? melhorDivisao(resultado, origem.ponto, Math.max(maxMercados, 2)) : null),
    [resultado, origem, maxMercados],
  );

  if (!dados || !pronto || !fontes) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.fundo }}>
        <ActivityIndicator color={cor.verde} size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <StatusBar style="dark" />
      {tela === 'lista' && (
        <Lista texto={texto} setTexto={setTexto} listas={listas} setListas={setListas} continuar={() => setTela('onde')} />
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
          voltar={() => setTela('lista')}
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
          voltar={() => setTela('onde')}
        />
      )}
    </View>
  );
}
