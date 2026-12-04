import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Botao, s } from '../componentes';
import { MAX_LISTAS, salvarLista, type ListaSalva } from '../logica/listas';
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

export default function Lista({ texto, setTexto, listas, setListas, continuar }: {
  texto: string;
  setTexto: (t: string) => void;
  listas: ListaSalva[];
  setListas: (l: ListaSalva[]) => void;
  continuar: () => void;
}) {
  const itens = useMemo(() => lerLista(texto), [texto]);
  const [salvando, setSalvando] = useState(false);
  const [nome, setNome] = useState('');
  const [aviso, setAviso] = useState('');
  const nomeNovo = !listas.some((l) => l.nome.toLowerCase() === nome.trim().toLowerCase());
  const precisaSubstituir = salvando && nomeNovo && listas.length >= MAX_LISTAS;

  function salvar(substituir?: string) {
    const r = salvarLista(listas, { nome, texto }, substituir);
    if (!r) return;
    setListas(r);
    setSalvando(false);
    setAviso(`Lista “${nome.trim()}” salva no celular.`);
  }
  return (
    <View style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
        <View>
          <Text style={[s.titulo, { color: cor.verde, fontSize: 36 }]} accessibilityRole="header">Cotei</Text>
          <Text style={s.suave}>Compare o mercado antes de sair</Text>
        </View>
        {listas.length > 0 && (
          <View style={{ gap: 6 }}>
            <Text style={s.rotulo}>Suas listas</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {listas.map((l) => (
                <View key={l.nome} style={[s.botaoSecundario, { flexDirection: 'row', paddingRight: 0, gap: 2 }]}>
                  <Pressable
                    onPress={() => { setTexto(l.texto); setAviso(`Lista “${l.nome}” aberta.`); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir a lista ${l.nome}`}
                    style={{ minHeight: 44, justifyContent: 'center' }}
                  >
                    <Text style={s.botaoSecundarioTexto}>{l.nome}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setListas(listas.filter((x) => x !== l))}
                    accessibilityRole="button"
                    accessibilityLabel={`Apagar a lista ${l.nome}`}
                    style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ fontSize: 18, color: cor.suave }}>×</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        )}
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
        {itens.length > 0 && !salvando && (
          <Pressable
            onPress={() => { setNome(listas.length ? '' : 'Compra do mês'); setSalvando(true); setAviso(''); }}
            accessibilityRole="button"
            style={{ minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 15, fontWeight: '600', color: cor.verde }}>Salvar esta lista</Text>
          </Pressable>
        )}
        {salvando && (
          <View style={[s.cartao, { padding: 12, gap: 8 }]}>
            <Text style={s.rotulo} nativeID="rotulo-nome">Nome da lista</Text>
            <TextInput
              accessibilityLabelledBy="rotulo-nome"
              value={nome}
              onChangeText={setNome}
              placeholder="Ex.: Compra do mês"
              placeholderTextColor="#8A958E"
              maxLength={30}
              style={s.entrada}
            />
            {precisaSubstituir ? (
              <>
                <Text style={s.suave}>Você já tem {MAX_LISTAS} listas. Qual quer substituir?</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {listas.map((l) => (
                    <Pressable key={l.nome} onPress={() => salvar(l.nome)} style={s.botaoSecundario} accessibilityRole="button" disabled={!nome.trim()}>
                      <Text style={s.botaoSecundarioTexto}>Substituir “{l.nome}”</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={() => setSalvando(false)} style={[s.botaoSecundario, { flex: 1 }]} accessibilityRole="button">
                <Text style={s.botaoSecundarioTexto}>Cancelar</Text>
              </Pressable>
              {!precisaSubstituir && (
                <Pressable
                  onPress={() => salvar()}
                  disabled={!nome.trim()}
                  style={[s.botaoSecundario, { flex: 1, backgroundColor: cor.verde, borderColor: cor.verde, opacity: nome.trim() ? 1 : 0.5 }]}
                  accessibilityRole="button"
                >
                  <Text style={[s.botaoSecundarioTexto, { color: '#FFFFFF', fontWeight: '600' }]}>Salvar</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
        {aviso ? <Text style={[s.suave, { color: cor.verdeEscuro }]}>{aviso}</Text> : null}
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
