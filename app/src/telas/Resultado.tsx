import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Aviso, Segmentos, Selo, SeloRede, s, Text } from '../componentes';
import { quando } from '../dados/fonte';
import { NOME_REDE, type DadosPrecos, type Loja } from '../dados/tipos';
import { km, reais, type Comparacao, type Escolha, type Modo, type ResultadoLoja } from '../logica/comparar';
import { linkPrecoErrado } from '../logica/aviso';
import type { Divisao } from '../logica/dividir';
import { cor } from '../tema';

const rede = (r: string) => NOME_REDE[r] ?? r;

export default function Resultado({ dados, resultado, divisao, maxMercados, modo, setModo, comoChegar, voltar }: {
  dados: DadosPrecos; resultado: Comparacao; divisao: Divisao | null; maxMercados: number;
  modo: Modo; setModo: (m: Modo) => void; comoChegar: (l: Loja) => void; voltar: () => void;
}) {
  const dividir = maxMercados > 1 && divisao != null;
  /** Em que rede cada item é comprado, quando a compra é dividida. */
  const ondeComprar: Record<number, string> = {};
  if (dividir) for (const p of divisao.partes) for (const i of p.itens) ondeComprar[i] = p.loja.rede;
  const [aba, setAba] = useState<'produto' | 'mercado'>('produto');
  const { lojas, itens, fechadas } = resultado;
  const [lojaAberta, setLojaAberta] = useState(0);
  const melhor = lojas[0];
  // Quanto se economiza em relação ao mercado mais caro que tem os mesmos itens.
  const comparaveis = melhor ? lojas.filter((l) => l.encontrados === melhor.encontrados) : [];
  const economia = comparaveis.length > 1 ? Math.round((Math.max(...comparaveis.map((l) => l.total)) - melhor.total) * 100) / 100 : 0;
  const maiorTotal = Math.max(1, ...lojas.map((l) => l.total));
  const atualizado = dados.atualizado_em;
  const redesUsadas = [...new Set(lojas.map((l) => l.loja.rede))];
  const atualizacao = redesUsadas.map((r) => dados.atualizado_em[r]).filter(Boolean).sort()[0];

  return (
    <View style={s.tela}>
      <ScrollView contentContainerStyle={s.conteudo}>
        <View style={[s.faixa, { paddingBottom: 18, gap: 12 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Pressable onPress={voltar} accessibilityRole="button" accessibilityLabel="Voltar" style={s.voltar} hitSlop={8}>
                <Text style={[s.voltarTexto, { color: '#FFFFFF' }]}>‹</Text>
              </Pressable>
              <Text style={[s.titulo, { color: '#FFFFFF' }]} accessibilityRole="header">Resultado</Text>
            </View>
            <View style={{ flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 3 }}>
              {(['loja', 'online'] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setModo(m)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: modo === m }}
                  style={{ paddingHorizontal: 12, minHeight: 34, justifyContent: 'center', borderRadius: 8, backgroundColor: modo === m ? '#FFFFFF' : 'transparent' }}
                >
                  <Text style={{ fontSize: 13, fontWeight: modo === m ? '600' : '400', color: modo === m ? cor.verdeEscuro : '#FFFFFF' }}>
                    {m === 'loja' ? 'Na loja' : 'Online'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          {!melhor ? null : dividir ? (
            <CartaoDivisao d={divisao} totalItens={itens.length} melhor={melhor} comoChegar={comoChegar} />
          ) : (
            <View style={{ gap: 4 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', letterSpacing: 0.6, color: cor.verdeTexto }}>MAIS BARATO PARA SUA LISTA</Text>
              <Text style={{ fontSize: 21, fontWeight: '700', color: '#FFFFFF' }}>{melhor.loja.nome}</Text>
              <Text style={{ fontSize: 38, fontWeight: '800', color: '#FFFFFF', lineHeight: 44 }}>{reais(melhor.total)}</Text>
              {economia > 0 && (
                <View style={{ alignSelf: 'flex-start', backgroundColor: cor.amarelo, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: cor.amareloTexto }}>💰 Economia de até {reais(economia)}</Text>
                </View>
              )}
              <Pressable
                onPress={() => comoChegar(melhor.loja)}
                accessibilityRole="link"
                accessibilityHint="Abre o caminho no Google Maps"
                style={{
                  marginTop: 8, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, paddingHorizontal: 12, minHeight: 44,
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                }}
              >
                <Text style={{ fontSize: 14, color: '#FFFFFF' }}>📍 {km(melhor.distanciaKm)} · {melhor.encontrados}/{itens.length} itens</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>Como chegar ›</Text>
              </Pressable>
            </View>
          )}
        </View>

        {!melhor ? (
          <Aviso>
            Nenhum mercado aberto com preços nesse raio.
            {fechadas.length ? ` Fechados agora: ${fechadas.map((l) => l.nome).join(', ')}.` : ''}
          </Aviso>
        ) : (
          <>
            {!dividir && divisao && (
              <Aviso>
                Dividindo em {divisao.partes.length} mercados: <Text style={{ fontWeight: '700' }}>{reais(divisao.total)}</Text>.
                {divisao.economia > 0 ? ` Economia de ${reais(divisao.economia)}` : ' Acha mais itens'} com +{km(divisao.kmAMais)}.
                Escolha “Até {divisao.partes.length}” na aba Mercados para ver como.
              </Aviso>
            )}
            {maxMercados > 1 && !divisao && lojas.length > 1 && (
              <Text style={s.suave}>Dividir a compra não sai mais barato para essa lista.</Text>
            )}

            {!dividir && melhor.faltando > 0 && (
              <Aviso>
                {melhor.faltando === 1 ? '1 item não foi encontrado' : `${melhor.faltando} itens não foram encontrados`} nesse
                mercado e não entrou no total. Veja em “Por produto”.
              </Aviso>
            )}

            {lojas.length > 1 && (
              <Text style={[s.rotulo, { fontWeight: '700', fontSize: 15 }]}>🏆  Ranking dos mercados</Text>
            )}
            {lojas.length > 1 && (
              <View style={s.cartao}>
                {dividir && (
                  <Text style={[s.suave, { paddingHorizontal: 14, paddingTop: 10 }]}>Comprando tudo em um mercado só:</Text>
                )}
                {lojas.map((l, n) => (
                  <LinhaLoja key={l.loja.id} l={l} n={n} total={itens.length} melhor={n === 0} comoChegar={comoChegar} maior={maiorTotal} base={melhor.total} />
                ))}
              </View>
            )}

            <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: cor.linha }} accessibilityRole="tablist">
              {(['produto', 'mercado'] as const).map((a) => (
                <Pressable
                  key={a}
                  onPress={() => setAba(a)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: aba === a }}
                  style={{
                    flex: 1, height: 44, alignItems: 'center', justifyContent: 'center',
                    borderBottomWidth: 3, borderBottomColor: aba === a ? cor.verde : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 15, fontWeight: aba === a ? '600' : '400', color: aba === a ? cor.texto : cor.suave }}>
                    {a === 'produto' ? 'Por produto' : 'Por mercado'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {aba === 'produto' ? (
              <View style={{ gap: 8 }}>
                {itens.map((r, n) => {
                  const opcoes = lojas
                    .filter((l, i, arr) => arr.findIndex((x) => x.loja.rede === l.loja.rede) === i)
                    .map((l) => ({ rede: l.loja.rede, e: r.porRede[l.loja.rede] }));
                  const precos = opcoes.filter((o) => o.e).map((o) => (o.e as Escolha).subtotal);
                  const menor = precos.length ? Math.min(...precos) : null;
                  return (
                    <View key={n} style={[s.cartao, { padding: 12, gap: 8 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                        <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto, flex: 1 }}>
                          {r.item.texto}{r.item.quantidade > 1 ? ` (${r.item.quantidade}x)` : ''}
                        </Text>
                        {r.mesmoProduto && <Selo texto="Mesmo produto" tipo="cinza" />}
                      </View>
                      {opcoes.map(({ rede: rd, e }) => (
                        <View key={rd} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                              <Text style={{ fontSize: 12, fontWeight: '600', color: cor.suave }}>{rede(rd)}</Text>
                              {ondeComprar[n] === rd && <Selo texto="Comprar aqui" />}
                            </View>
                            <Text style={{ fontSize: 13, color: e ? cor.texto : cor.suave }}>
                              {e ? e.produto.nome : 'Não encontrado'}
                            </Text>
                            {e && <Detalhes e={e} atualizado={atualizado} />}
                          </View>
                          {e && (
                            <Text style={{
                              fontSize: 14,
                              fontWeight: e.subtotal === menor ? '700' : '500',
                              color: e.subtotal === menor && precos.length > 1 ? cor.verde : cor.texto,
                            }}>
                              {reais(e.subtotal)}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  );
                })}
              </View>
            ) : (
              <PorMercado
                lojas={dividir ? divisao.partes.map((p) => lojas.find((l) => l.loja.id === p.loja.id) as ResultadoLoja) : lojas}
                divisao={dividir ? divisao : null}
                resultado={resultado}
                atualizado={atualizado}
                sel={lojaAberta}
                setSel={setLojaAberta}
                comoChegar={comoChegar}
              />
            )}

            <Text style={[s.suave, { textAlign: 'center' }]}>
              {atualizacao ? `Preços atualizados ${quando(atualizacao)}. ` : ''}
              Preços dos sites dos mercados; na loja podem variar.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Detalhes({ e, atualizado }: { e: Escolha; atualizado: Record<string, string> }) {
  const extra: string[] = [];
  if (e.atacado) extra.push(`preço de atacado (a partir de ${e.produto.qtdAtacado} un)`);
  else if (e.produto.precoAtacado && e.produto.qtdAtacado)
    extra.push(`${reais(e.produto.precoAtacado)} levando ${e.produto.qtdAtacado} ou mais`);
  const quandoColetado = atualizado[e.produto.rede] ? quando(atualizado[e.produto.rede]) : undefined;
  const avisar = () =>
    Linking.openURL(linkPrecoErrado(e.produto, e.precoUnitario, rede(e.produto.rede), quandoColetado)).catch(() => {});
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
      {e.produto.soOnline && <Selo texto="Só online" tipo="online" />}
      {extra.length > 0 && <Text style={{ fontSize: 12, color: cor.suave }}>{extra.join(' · ')}</Text>}
      <Pressable
        onPress={avisar}
        accessibilityRole="button"
        accessibilityLabel={`Avisar preço errado de ${e.produto.nome}`}
        hitSlop={{ top: 12, bottom: 12, left: 4, right: 4 }}
      >
        <Text style={{ fontSize: 12, color: cor.verde, textDecorationLine: 'underline' }}>Preço errado?</Text>
      </Pressable>
    </View>
  );
}

function LinhaLoja({ l, n, total, melhor, comoChegar, maior, base }: {
  l: ResultadoLoja; n: number; total: number; melhor: boolean; comoChegar: (l: Loja) => void; maior: number; base: number;
}) {
  const diferenca = Math.round((l.total - base) * 100) / 100;
  return (
    <Pressable
      onPress={() => comoChegar(l.loja)}
      accessibilityRole="link"
      accessibilityHint="Abre o caminho no Google Maps"
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11,
        paddingHorizontal: 12, borderTopWidth: n ? 1 : 0, borderTopColor: cor.divisor,
      }}
    >
      <SeloRede rede={l.loja.rede} />
      <View style={{ gap: 2, flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto }}>{l.loja.nome}</Text>
        <Text style={{ fontSize: 12, color: cor.suave }}>{km(l.distanciaKm)} · {l.encontrados}/{total} itens · Como chegar ›</Text>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: cor.divisor, marginTop: 4, overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(8, (l.total / maior) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: melhor ? cor.verde : '#9AA6A0' }} />
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: melhor ? cor.verde : cor.texto }}>{reais(l.total)}</Text>
        {!melhor && diferenca > 0 && <Text style={{ fontSize: 11, fontWeight: '600', color: cor.vermelho }}>+ {reais(diferenca)}</Text>}
      </View>
    </Pressable>
  );
}

function PorMercado({ lojas, divisao, resultado, atualizado, sel: selBruto, setSel, comoChegar }: {
  lojas: ResultadoLoja[]; divisao: Divisao | null; resultado: Comparacao; atualizado: Record<string, string>;
  sel: number; setSel: (n: number) => void; comoChegar: (l: Loja) => void;
}) {
  const sel = Math.min(selBruto, lojas.length - 1);
  const l = lojas[sel];
  const parte = divisao?.partes.find((p) => p.loja.id === l.loja.id);
  const indices = parte ? parte.itens : resultado.itens.map((_, i) => i);
  return (
    <View style={{ gap: 10 }}>
      {lojas.length > 1 && (
        <Segmentos opcoes={lojas.map((x, i) => ({ valor: i, texto: rede(x.loja.rede) }))} valor={sel} onChange={setSel} />
      )}
      <View style={s.cartao}>
        {indices.map((i, n) => {
          const r = resultado.itens[i];
          const e = r.porRede[l.loja.rede];
          return (
            <View
              key={n}
              style={{
                flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 10, paddingHorizontal: 14,
                borderTopWidth: n ? 1 : 0, borderTopColor: cor.divisor,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: cor.texto }}>
                  {r.item.quantidade}x {r.item.texto}
                </Text>
                <Text style={{ fontSize: 12, color: cor.suave }}>{e ? e.produto.nome : 'Não encontrado nesse mercado'}</Text>
                {e && <Detalhes e={e} atualizado={atualizado} />}
              </View>
              <Text style={{ fontSize: 14, fontWeight: '600', color: e ? cor.texto : cor.suave }}>{e ? reais(e.subtotal) : '—'}</Text>
            </View>
          );
        })}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 14, borderTopWidth: 1, borderTopColor: cor.linha }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: cor.texto }}>Total</Text>
          <Text style={{ fontSize: 15, fontWeight: '700', color: cor.texto }}>{reais(parte ? parte.subtotal : l.total)}</Text>
        </View>
      </View>
      <Pressable onPress={() => comoChegar(l.loja)} style={s.botaoSecundario} accessibilityRole="link">
        <Text style={s.botaoSecundarioTexto}>Como chegar ao {l.loja.nome} ›</Text>
      </Pressable>
    </View>
  );
}

function CartaoDivisao({ d, totalItens, melhor, comoChegar }: {
  d: Divisao; totalItens: number; melhor: ResultadoLoja; comoChegar: (l: Loja) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 12, fontWeight: '600', letterSpacing: 0.5, color: cor.verdeTexto }}>
        MAIS BARATO DIVIDINDO EM {d.partes.length} MERCADOS
      </Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontSize: 15, color: '#E4F2E9' }}>{d.encontrados} de {totalItens} itens com preço</Text>
        <Text style={{ fontSize: 22, fontWeight: '700', color: '#FFFFFF' }}>{reais(d.total)}</Text>
      </View>
      {d.partes.map((p) => (
        <Pressable
          key={p.loja.id}
          onPress={() => comoChegar(p.loja)}
          accessibilityRole="link"
          accessibilityHint="Abre o caminho no Google Maps"
          style={{ backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 12, padding: 12, gap: 2 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF', flex: 1 }}>{p.loja.nome}</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }}>{reais(p.subtotal)}</Text>
          </View>
          <Text style={{ fontSize: 13, color: '#E4F2E9' }}>
            {p.itens.length} {p.itens.length === 1 ? 'item' : 'itens'} · {km(p.distanciaKm)} · Como chegar ›
          </Text>
        </Pressable>
      ))}
      <Text style={{ fontSize: 13, color: '#FFFFFF' }}>
        {d.economia > 0 ? `Economia de ${reais(d.economia)}` : 'Acha mais itens'} em relação a comprar tudo no {melhor.loja.nome}
        {' '}· +{km(d.kmAMais)} de caminho
      </Text>
    </View>
  );
}
