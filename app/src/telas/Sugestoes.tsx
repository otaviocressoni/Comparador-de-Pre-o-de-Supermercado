// Produtos básicos por categoria: um toque põe (ou tira) da lista.
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Abas, Botao, Faixa, Pilula, s, Text, type AbaApp } from '../componentes';
import { BASICOS, CATEGORIAS } from '../logica/categorias';
import { adicionar, remover, temNaLista } from '../logica/itens';
import { lerLista } from '../logica/texto';
import { cor, corCategoria } from '../tema';

export default function Sugestoes({ texto, setTexto, ir, comparar }: {
  texto: string; setTexto: (t: string) => void; ir: (a: AbaApp) => void; comparar: () => void;
}) {
  const itens = useMemo(() => lerLista(texto), [texto]);
  const [filtro, setFiltro] = useState('todas');
  const grupos = [
    { id: 'basicos', nome: 'Mais comprados', icone: '⭐', sugestoes: BASICOS },
    ...CATEGORIAS,
  ].filter((c) => filtro === 'todas' || c.id === filtro);

  function alternar(nome: string) {
    setTexto(temNaLista(itens, nome) ? remover(texto, nome) : adicionar(texto, nome));
  }

  return (
    <View style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo}>
        <Faixa titulo="Sugestões" sub="Toque para pôr na lista. Toque de novo para tirar." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
          <View style={{ width: 12 }} />
          {[{ id: 'todas', nome: 'Todas' }, ...CATEGORIAS].map((c) => (
            <Pilula key={c.id} texto={c.nome} ativa={filtro === c.id} onPress={() => setFiltro(c.id)} />
          ))}
          <View style={{ width: 12 }} />
        </ScrollView>
        {grupos.map((c) => (
          <View key={c.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[s.icone, { backgroundColor: corCategoria[c.id] ?? '#FFF6D9' }]}><Text style={{ fontSize: 15 }}>{c.icone}</Text></View>
              <Text style={[s.rotulo, { fontWeight: '700' }]}>{c.nome}</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {c.sugestoes.map((nome) => {
                const tem = temNaLista(itens, nome);
                return (
                  <Pilula
                    key={nome}
                    texto={(tem ? '✓ ' : '+ ') + nome}
                    ativa={tem}
                    onPress={() => alternar(nome)}
                    rotulo={tem ? `Tirar ${nome} da lista` : `Pôr ${nome} na lista`}
                  />
                );
              })}
            </View>
          </View>
        ))}
        <Text style={[s.suave, { color: cor.suave }]}>Quer um tamanho ou marca? Ajuste na aba Lista ou digite lá, ex.: “café pilão 500g”.</Text>
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: 10 }]}>
        <Botao
          texto="Comparar preços"
          sub={itens.length ? `${itens.length} ${itens.length === 1 ? 'item' : 'itens'} na lista` : undefined}
          onPress={comparar}
          desativado={itens.length === 0}
        />
      </View>
      <Abas atual="sugestoes" ir={ir} />
    </View>
  );
}
