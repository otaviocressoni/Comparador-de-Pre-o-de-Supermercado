import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { atualizar, carregarLocal } from './src/dados/fonte';
import type { DadosPrecos } from './src/dados/tipos';
import { comparar, prepararProdutos, type Modo } from './src/logica/comparar';
import { lerLista } from './src/logica/texto';
import { cor } from './src/tema';
import Lista from './src/telas/Lista';
import Onde, { type Origem } from './src/telas/Onde';
import Resultado from './src/telas/Resultado';

type Tela = 'lista' | 'onde' | 'resultado';
const CHAVE = 'cotei:estado';

export default function App() {
  const [dados, setDados] = useState<DadosPrecos | null>(null);
  const [tela, setTela] = useState<Tela>('lista');
  const [texto, setTexto] = useState('');
  const [origem, setOrigem] = useState<Origem | null>(null);
  const [raio, setRaio] = useState(5);
  const [modo, setModo] = useState<Modo>('loja');
  const [pronto, setPronto] = useState(false);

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
      } catch {}
      setPronto(true);
      const novo = await atualizar(local);
      if (novo) setDados(novo);
    })();
  }, []);

  // Guarda a lista e o local no celular (funciona sem internet na próxima vez).
  useEffect(() => {
    if (pronto) AsyncStorage.setItem(CHAVE, JSON.stringify({ texto, origem, raio })).catch(() => {});
  }, [pronto, texto, origem, raio]);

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

  if (!dados || !pronto) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.fundo }}>
        <ActivityIndicator color={cor.verde} size="large" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <StatusBar style="dark" />
      {tela === 'lista' && <Lista texto={texto} setTexto={setTexto} continuar={() => setTela('onde')} />}
      {tela === 'onde' && (
        <Onde
          dados={dados}
          origem={origem}
          setOrigem={setOrigem}
          raio={raio}
          setRaio={setRaio}
          voltar={() => setTela('lista')}
          comparar={() => setTela('resultado')}
        />
      )}
      {tela === 'resultado' && resultado && (
        <Resultado dados={dados} resultado={resultado} modo={modo} setModo={setModo} voltar={() => setTela('onde')} />
      )}
    </View>
  );
}
