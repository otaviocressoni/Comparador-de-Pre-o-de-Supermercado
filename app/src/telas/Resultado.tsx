import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Aviso, Segmentos, Selo, SeloRede, s, Text } from '../componentes';
import { quando } from '../dados/fonte';
import { NOME_REDE, type DadosPrecos, type Loja } from '../dados/tipos';
import { km, reais, type Comparacao, type Escolha, type Modo, type ResultadoLoja } from '../logica/comparar';
import { linkPrecoErrado } from '../logica/aviso';
import { soParaSocios } from '../logica/socios';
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
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Pressable onPress={voltar} accessibilityRole="button" accessibilityLabel="Voltar" style={s.voltar} hitSlop={8}>
              <Text style={s.voltarTexto}>‹</Text>
            </Pressable>
            <Text style={s.titulo} accessibilityRole="header">Resultado</Text>
          </View>
          <View style={{ width: 150 }}>
            <Segmentos
              opcoes={[{ valor: 'loja', texto: 'Na loja' }, { valor: 'online', texto: 'Online' }]}
              valor={modo}
              onChange={setModo}
            />
          </View>
        </View>

        {melhor && (
          <View style={{ backgroundColor: cor.verdeClaro, borderWidth: 1, borderColor: cor.verdeBorda, borderRadius: 16, padding: 16, gap: 4 }}>
            {dividir ? (
              <CartaoDivisao d={divisao} totalItens={itens.length} melhor={melhor} comoChegar={comoChegar} />
            ) : (
              <>
                <Text style={s.secao}>Mais barato para sua lista</Text>
                <Text style={{ fontSize: 19, fontWeight: '700', color: cor.texto }}>{melhor.loja.nome}</Text>
                {soParaSocios(melhor.loja) && <Selo texto="Só sócios" tipo="cinza" />}
                <Text style={{ fontSize: 36, fontWeight: '700', color: cor.verde, lineHeight: 42 }}>{reais(melhor.total)}</Text>
                <Text style={{ fontSize: 13, color: cor.suave }}>
                  {km(melhor.distanciaKm)} · {melhor.encontrados} de {itens.length} itens com preço
                  {economia > 0 ? ' · ' : ''}
                  {economia > 0 && <Text style={{ fontWeight: '700', color: cor.verde }}>economia de até {reais(economia)}</Text>}
                </Text>
                <Pressable
                  onPress={() => comoChegar(melhor.loja)}
                  accessibilityRole="link"
                  accessibilityHint="Abre o caminho no Google Maps"
                  style={({ pressed }) => [{
                    marginTop: 10, backgroundColor: pressed ? cor.verdeEscuro : cor.verde, borderRadius: 12, minHeight: 46,
                    alignItems: 'center', justifyContent: 'center',
                  }]}
                >
                  <Text style={{ fontSize: 15, fontWeight: '600', color: '#FFFFFF' }}>Como chegar</Text>
                </Pressable>
              </>
            )}
          </View>
        )}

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
              <Text style={s.secao}>Ranking dos mercados</Text>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: cor.texto }}>{l.loja.nome}</Text>
          {soParaSocios(l.loja) && <Selo texto="Só sócios" tipo="cinza" />}
        </View>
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
      <Text style={s.secao}>Mais barato dividindo em {d.partes.length} mercados</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontSize: 14, color: cor.suave }}>{d.encontrados} de {totalItens} itens com preço</Text>
        <Text style={{ fontSize: 28, fontWeight: '700', color: cor.verde }}>{reais(d.total)}</Text>
      </View>
      {d.partes.map((p) => (
        <Pressable
          key={p.loja.id}
          onPress={() => comoChegar(p.loja)}
          accessibilityRole="link"
          accessibilityHint="Abre o caminho no Google Maps"
          style={{ backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.verdeBorda, borderRadius: 12, padding: 12, gap: 2 }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: cor.texto, flex: 1 }}>{p.loja.nome}</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: cor.texto }}>{reais(p.subtotal)}</Text>
          </View>
          <Text style={{ fontSize: 13, color: cor.suave }}>
            {p.itens.length} {p.itens.length === 1 ? 'item' : 'itens'} · {km(p.distanciaKm)} · Como chegar ›
          </Text>
        </Pressable>
      ))}
      <Text style={{ fontSize: 13, color: cor.texto }}>
        {d.economia > 0 ? `Economia de ${reais(d.economia)}` : 'Acha mais itens'} em relação a comprar tudo no {melhor.loja.nome}
        {' '}· +{km(d.kmAMais)} de caminho
      </Text>
    </View>
  );
}
