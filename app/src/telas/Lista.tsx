import { useMemo } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Botao, s } from '../componentes';
import { lerLista } from '../logica/texto';
import { cor } from '../tema';

function descreverTamanho(t: string | null): string {
  if (!t) return 'Qualquer tamanho';
  const m = /^(g|ml|un)([\d.]+)(?:x(\d+))?$/.exec(t);
  if (!m) return t;
  const v = Number(m[2]);
  const base = m[1] === 'g' ? (v >= 1000 ? `${v / 1000} kg` : `${v} g`) : m[1] === 'ml' ? (v >= 1000 ? `${v / 1000} L` : `${v} ml`) : `${v} un`;
  return (m[3] ? `${base} com ${m[3]}` : base).replace('.', ',');
}

export default function Lista({ texto, setTexto, continuar }: {
  texto: string; setTexto: (t: string) => void; continuar: () => void;
}) {
  const itens = useMemo(() => lerLista(texto), [texto]);
  return (
    <View style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={[s.titulo, { color: cor.verde, fontSize: 28 }]} accessibilityRole="header">Cotei</Text>
          <Text style={s.suave}>Compare o mercado antes de sair</Text>
        </View>
        <View style={{ gap: 6 }}>
          <Text style={s.rotulo} nativeID="rotulo-lista">Escreva ou cole sua lista</Text>
          <TextInput
            accessibilityLabelledBy="rotulo-lista"
            multiline
            value={texto}
            onChangeText={setTexto}
            placeholder={'2 arroz 5kg\nfeijão carioca\ncafé 500g\nleite integral'}
            placeholderTextColor="#8A958E"
            style={[s.entrada, { minHeight: 130, textAlignVertical: 'top', lineHeight: 21 }]}
          />
          <Text style={s.suave}>Um item por linha. Pode pôr a quantidade na frente e o tamanho (5kg, 1L).</Text>
        </View>
        {itens.length > 0 && (
          <>
            <Text style={[s.rotulo, { fontSize: 16 }]}>
              Entendemos {itens.length} {itens.length === 1 ? 'item' : 'itens'}
            </Text>
            <View style={s.cartao}>
              {itens.map((i, n) => (
                <View
                  key={n}
                  style={{
                    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11,
                    paddingHorizontal: 14, borderTopWidth: n ? 1 : 0, borderTopColor: cor.divisor,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto }}>{i.texto}</Text>
                    <Text style={{ fontSize: 12, color: cor.suave }}>{descreverTamanho(i.tamanho)}</Text>
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto }}>{i.quantidade}x</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
      <View style={s.rodape}>
        <Botao texto="Continuar" onPress={continuar} desativado={itens.length === 0} />
      </View>
    </View>
  );
}
