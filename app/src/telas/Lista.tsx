import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Abas, Botao, Numero, Pilula, s, Text, TextInput, type AbaApp } from '../componentes';
import type { Produto } from '../logica/comparar';
import { CATEGORIAS, OUTROS, categoriaDe, type Categoria } from '../logica/categorias';
import { adicionar, descreverTamanho, mudarQuantidade, semTamanho, tamanhosPara } from '../logica/itens';
import { MAX_LISTAS, salvarLista, type ListaSalva } from '../logica/listas';
import { lerLista, normalizar, type ItemLista } from '../logica/texto';
import { cor, corCategoria } from '../tema';

const ORDEM = [...CATEGORIAS, OUTROS];

export default function Lista({ texto, setTexto, listas, setListas, produtos, mercadosPerto, ir, comparar }: {
  texto: string;
  setTexto: (t: string) => void;
  listas: ListaSalva[];
  setListas: (l: ListaSalva[]) => void;
  produtos: Produto[];
  /** Mercados com preço no raio escolhido (null se ainda não escolheu de onde sai). */
  mercadosPerto: number | null;
  ir: (a: AbaApp) => void;
  comparar: () => void;
}) {
  const itens = useMemo(() => lerLista(texto), [texto]);
  const [busca, setBusca] = useState('');
  const [escrevendo, setEscrevendo] = useState(false);
  const [rascunho, setRascunho] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [nome, setNome] = useState('');
  const [aviso, setAviso] = useState('');
  const nomeNovo = !listas.some((l) => l.nome.toLowerCase() === nome.trim().toLowerCase());
  const precisaSubstituir = salvando && nomeNovo && listas.length >= MAX_LISTAS;

  // Itens agrupados por seção do mercado, guardando a posição de cada um na lista.
  const secoes = useMemo(() => {
    const grupos = new Map<Categoria, { item: ItemLista; indice: number }[]>();
    itens.forEach((item, indice) => {
      const c = categoriaDe(item.texto);
      grupos.set(c, [...(grupos.get(c) ?? []), { item, indice }]);
    });
    return ORDEM.filter((c) => grupos.has(c)).map((c) => ({ cat: c, itens: grupos.get(c)! }));
  }, [itens]);

  // Enquanto digita: produtos básicos parecidos e tamanhos que os mercados vendem.
  const q = normalizar(busca).trim();
  const parecidos = q.length >= 2
    ? CATEGORIAS.flatMap((c) => c.sugestoes).filter((x) => normalizar(x).startsWith(q) && normalizar(x) !== q).slice(0, 4)
    : [];
  const tamanhos = useMemo(() => (q.length >= 3 ? tamanhosPara(busca, produtos) : []), [busca, produtos, q.length]);

  function por(novo: string) {
    if (!novo.trim()) return;
    setTexto(adicionar(texto, novo));
    setBusca('');
    setAviso('');
  }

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
        <View style={[s.faixa, { paddingBottom: 46, gap: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: cor.amarelo, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: cor.verdeEscuro, fontSize: 20, fontWeight: '800' }}>✓</Text>
            </View>
            <View>
              <Text style={[s.titulo, { color: '#FFFFFF', fontSize: 30, lineHeight: 34 }]} accessibilityRole="header">Cotei</Text>
              <Text style={{ fontSize: 13, color: '#D5EBDD' }}>Compare o mercado antes de sair</Text>
            </View>
          </View>
          {listas.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {listas.map((l) => (
                <View key={l.nome} style={[s.pilula, { flexDirection: 'row', alignItems: 'center', paddingRight: 0, backgroundColor: 'rgba(255,255,255,0.14)', borderColor: 'rgba(255,255,255,0.35)' }]}>
                  <Pressable
                    onPress={() => { setTexto(l.texto); setAviso(`Lista “${l.nome}” aberta.`); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir a lista ${l.nome}`}
                    style={{ minHeight: 38, justifyContent: 'center' }}
                  >
                    <Text style={[s.pilulaTexto, { color: '#FFFFFF', fontWeight: '600' }]}>{l.nome}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setListas(listas.filter((x) => x !== l))}
                    accessibilityRole="button"
                    accessibilityLabel={`Apagar a lista ${l.nome}`}
                    style={{ width: 34, height: 38, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Text style={{ fontSize: 16, color: '#D5EBDD' }}>×</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Digitar um item (Enter põe na lista) */}
        <View style={{ gap: 8, marginTop: -44 }}>
          <TextInput
            accessibilityLabel="Adicionar produto"
            value={busca}
            onChangeText={setBusca}
            onSubmitEditing={() => por(busca)}
            returnKeyType="done"
            blurOnSubmit={false}
            placeholder="🔍  Adicionar produto (ex.: arroz 5kg)"
            placeholderTextColor="#8A958E"
            style={[s.entrada, s.sombra, { borderColor: cor.cartao, paddingVertical: 14 }]}
          />
          {q.length >= 2 && (
            <View style={[s.cartao, { padding: 12, gap: 10 }]}>
              <Pressable onPress={() => por(busca)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <MaisRedondo />
                <Text style={{ fontSize: 15, color: cor.texto, flex: 1 }}>
                  Pôr <Text style={{ fontWeight: '600' }}>“{busca.trim()}”</Text> na lista
                </Text>
              </Pressable>
              {parecidos.map((p) => (
                <Pressable key={p} onPress={() => por(p)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <MaisRedondo />
                  <Text style={{ fontSize: 15, color: cor.texto }}>{p}</Text>
                </Pressable>
              ))}
              {tamanhos.length > 0 && (
                <View style={{ gap: 6 }}>
                  <Text style={s.suave}>Ou escolha o tamanho:</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {tamanhos.map((t) => (
                      <Pilula key={t} texto={descreverTamanho(t)} onPress={() => por(`${busca.trim()} ${descreverTamanho(t)}`)} />
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}
          {!escrevendo ? (
            <Pressable onPress={() => setEscrevendo(true)} accessibilityRole="button" style={{ minHeight: 36, justifyContent: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: cor.verde }}>✍️  Escrever ou colar uma lista inteira</Text>
            </Pressable>
          ) : (
            <View style={[s.cartao, { padding: 12, gap: 8 }]}>
              <TextInput
                accessibilityLabel="Escreva ou cole sua lista"
                multiline
                autoFocus
                value={rascunho}
                onChangeText={setRascunho}
                placeholder={'2 arroz 5kg\nfeijão carioca\ncafé 500g\nleite integral'}
                placeholderTextColor="#8A958E"
                style={[s.entrada, { minHeight: 120, textAlignVertical: 'top', lineHeight: 21 }]}
              />
              <Text style={s.suave}>Um item por linha. Pode pôr a quantidade na frente e o tamanho (5kg, 1L).</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={() => { setEscrevendo(false); setRascunho(''); }} style={[s.botaoSecundario, { flex: 1 }]} accessibilityRole="button">
                  <Text style={s.botaoSecundarioTexto}>Cancelar</Text>
                </Pressable>
                <Pressable
                  onPress={() => { por(rascunho); setRascunho(''); setEscrevendo(false); }}
                  style={[s.botaoSecundario, { flex: 1, backgroundColor: cor.verde, borderColor: cor.verde }]}
                  accessibilityRole="button"
                >
                  <Text style={[s.botaoSecundarioTexto, { color: '#FFFFFF', fontWeight: '600' }]}>Pôr na lista</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {itens.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Numero valor={String(itens.length)} legenda={itens.length === 1 ? 'item na lista' : 'itens na lista'} />
            <Numero valor={String(secoes.length)} legenda={secoes.length === 1 ? 'seção' : 'seções'} />
            <Numero valor={mercadosPerto == null ? '–' : String(mercadosPerto)} legenda="mercados perto" destaque />
          </View>
        )}

        {itens.length === 0 ? (
          <View style={[s.cartao, { padding: 16, gap: 10, alignItems: 'flex-start' }]}>
            <Text style={{ fontSize: 15, color: cor.texto }}>Sua lista está vazia.</Text>
            <Text style={s.suave}>Digite um produto acima ou escolha entre os mais comprados.</Text>
            <Pressable onPress={() => ir('sugestoes')} style={s.botaoSecundario} accessibilityRole="button">
              <Text style={s.botaoSecundarioTexto}>Ver sugestões ✨</Text>
            </Pressable>
          </View>
        ) : (
          secoes.map(({ cat, itens: doGrupo }) => (
            <View key={cat.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[s.icone, { backgroundColor: corCategoria[cat.id] }]}><Text style={{ fontSize: 15 }}>{cat.icone}</Text></View>
                  <Text style={[s.rotulo, { fontWeight: '700' }]}>{cat.nome}</Text>
                </View>
                <Text style={s.suave}>{doGrupo.length} {doGrupo.length === 1 ? 'item' : 'itens'}</Text>
              </View>
              <View style={s.cartao}>
                {doGrupo.map(({ item, indice }, n) => (
                  <View
                    key={indice}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, paddingHorizontal: 14,
                      borderTopWidth: n ? 1 : 0, borderTopColor: cor.divisor,
                    }}
                  >
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={{ fontSize: 15, color: cor.texto }}>{maiuscula(semTamanho(item.texto))}</Text>
                      <Text style={{ fontSize: 12, color: cor.suave }}>{descreverTamanho(item.tamanho)}</Text>
                    </View>
                    <Contador
                      valor={item.quantidade}
                      nome={item.texto}
                      mudar={(d) => setTexto(mudarQuantidade(texto, indice, d))}
                    />
                  </View>
                ))}
              </View>
            </View>
          ))
        )}

        {itens.length > 0 && !salvando && (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pressable
              onPress={() => { setNome(listas.length ? '' : 'Compra do mês'); setSalvando(true); setAviso(''); }}
              accessibilityRole="button"
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 15, fontWeight: '600', color: cor.verde }}>Salvar esta lista</Text>
            </Pressable>
            <Pressable onPress={() => { setTexto(''); setAviso(''); }} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, color: cor.suave }}>Limpar lista</Text>
            </Pressable>
          </View>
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
      </ScrollView>
      <View style={[s.rodape, { paddingBottom: 10 }]}>
        <Botao
          texto="Comparar preços"
          sub={itens.length ? `${itens.length} ${itens.length === 1 ? 'item' : 'itens'} na lista` : undefined}
          onPress={comparar}
          desativado={itens.length === 0}
        />
      </View>
      <Abas atual="lista" ir={ir} />
    </View>
  );
}

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function MaisRedondo() {
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: cor.verde, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '700', lineHeight: 20 }}>+</Text>
    </View>
  );
}

export function Contador({ valor, nome, mudar }: { valor: number; nome: string; mudar: (delta: number) => void }) {
  const botao = (d: number, t: string, rotulo: string) => (
    <Pressable
      onPress={() => mudar(d)}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      hitSlop={6}
      style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: d > 0 ? cor.verde : cor.cinza, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontSize: 18, fontWeight: '700', color: d > 0 ? '#FFFFFF' : cor.texto, lineHeight: 20 }}>{t}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {botao(-1, valor === 1 ? '×' : '−', valor === 1 ? `Tirar ${nome} da lista` : `Menos ${nome}`)}
      <Text style={{ minWidth: 20, textAlign: 'center', fontSize: 15, fontWeight: '600', color: cor.texto }}>{valor}</Text>
      {botao(1, '+', `Mais ${nome}`)}
    </View>
  );
}
