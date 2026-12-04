import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text as RNText, TextInput as RNTextInput, View, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { cor, fonte, fontePara, fonteTitulo } from './tema';

/** Texto com a fonte do app: troca o fontWeight pela fonte Outfit do mesmo peso (no Android o peso sozinho não funciona). */
export function Text({ style, ...props }: TextProps) {
  const plano = StyleSheet.flatten(style) ?? {};
  const { fontWeight, fontFamily, ...resto } = plano;
  return <RNText {...props} style={[resto, { fontFamily: fontFamily ?? fontePara(fontWeight) }]} />;
}

export function TextInput({ style, ...props }: TextInputProps) {
  return <RNTextInput {...props} style={[{ fontFamily: fonte }, style]} />;
}

export function Cabecalho({ titulo, voltar, direita }: { titulo: string; voltar?: () => void; direita?: ReactNode }) {
  return (
    <View style={s.cabecalho}>
      <View style={s.linha}>
        {voltar && (
          <Pressable onPress={voltar} accessibilityRole="button" accessibilityLabel="Voltar" style={s.voltar} hitSlop={8}>
            <Text style={s.voltarTexto}>‹</Text>
          </Pressable>
        )}
        <Text style={s.titulo} accessibilityRole="header">{titulo}</Text>
      </View>
      {direita}
    </View>
  );
}

export function Botao({ texto, sub, onPress, desativado, estilo }: {
  texto: string; sub?: string; onPress: () => void; desativado?: boolean; estilo?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desativado}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!desativado }}
      style={({ pressed }) => [s.botao, desativado && s.botaoDesativado, pressed && { backgroundColor: cor.verdeEscuro }, estilo]}
    >
      <Text style={s.botaoTexto}>{texto}</Text>
      {sub ? <Text style={s.botaoSub}>{sub}</Text> : null}
    </Pressable>
  );
}

/** Botões lado a lado em que só um fica marcado (ex.: Meu local / Endereço). */
export function Segmentos<T extends string | number>({ opcoes, valor, onChange, rotulo }: {
  opcoes: { valor: T; texto: string }[]; valor: T; onChange: (v: T) => void; rotulo?: (v: T) => string;
}) {
  return (
    <View style={s.segmentos} accessibilityRole="radiogroup">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={String(o.valor)}
            onPress={() => onChange(o.valor)}
            accessibilityRole="radio"
            accessibilityState={{ selected: ativo }}
            accessibilityLabel={rotulo?.(o.valor)}
            style={[s.segmento, ativo && s.segmentoAtivo]}
          >
            <Text style={[s.segmentoTexto, ativo && s.segmentoTextoAtivo]}>{o.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Selo({ texto, tipo = 'verde' }: { texto: string; tipo?: 'verde' | 'online' | 'cinza' }) {
  const fundo = tipo === 'verde' ? cor.verdeClaro : tipo === 'online' ? cor.online : cor.cinza;
  const txt = tipo === 'verde' ? cor.verdeEscuro : tipo === 'online' ? cor.avisoTexto : cor.suave;
  return (
    <View style={[s.selo, { backgroundColor: fundo }]}>
      <Text style={[s.seloTexto, { color: txt }]}>{texto}</Text>
    </View>
  );
}

export function Aviso({ children }: { children: ReactNode }) {
  return (
    <View style={s.aviso}>
      <Text style={s.avisoTexto}>{children}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { paddingHorizontal: 20, paddingTop: 44, paddingBottom: 24, gap: 14 },
  rodape: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 8, backgroundColor: cor.fundo },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  voltar: { width: 44, height: 44, marginLeft: -12, alignItems: 'center', justifyContent: 'center' },
  voltarTexto: { fontSize: 34, lineHeight: 36, color: cor.texto },
  titulo: { fontSize: 24, fontFamily: fonteTitulo, color: cor.texto },
  rotulo: { fontSize: 14, fontWeight: '600', color: cor.texto },
  suave: { fontSize: 13, color: cor.suave, lineHeight: 18 },
  cartao: { backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.linha, borderRadius: 14, overflow: 'hidden' },
  entrada: {
    borderWidth: 1, borderColor: cor.borda, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: cor.texto, backgroundColor: cor.cartao,
  },
  botao: {
    minHeight: 56, borderRadius: 14, backgroundColor: cor.verde, alignItems: 'center', justifyContent: 'center', paddingVertical: 8,
  },
  botaoDesativado: { backgroundColor: '#9DB8A6' },
  botaoTexto: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  botaoSub: { color: cor.verdeTexto, fontSize: 12, marginTop: 2 },
  botaoSecundario: {
    minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: cor.borda, backgroundColor: cor.cartao,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
  },
  botaoSecundarioTexto: { fontSize: 14, color: cor.texto, fontWeight: '500' },
  segmentos: { flexDirection: 'row', backgroundColor: cor.cinza, borderRadius: 12, padding: 4, gap: 4 },
  segmento: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  segmentoAtivo: { backgroundColor: cor.cartao, elevation: 1 },
  segmentoTexto: { fontSize: 13, color: cor.texto },
  segmentoTextoAtivo: { fontWeight: '600' },
  selo: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, alignSelf: 'flex-start' },
  seloTexto: { fontSize: 11, fontWeight: '600' },
  aviso: { backgroundColor: cor.avisoFundo, borderColor: cor.avisoBorda, borderWidth: 1, borderRadius: 12, padding: 12 },
  avisoTexto: { fontSize: 13, lineHeight: 18, color: cor.texto },
  secao: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, color: cor.suave, textTransform: 'uppercase' },
  abas: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: cor.linha, backgroundColor: cor.cartao },
  pilula: {
    minHeight: 38, borderRadius: 99, borderWidth: 1, borderColor: cor.borda, backgroundColor: cor.cartao,
    paddingHorizontal: 13, justifyContent: 'center',
  },
  pilulaAtiva: { backgroundColor: cor.verdeClaro, borderColor: cor.verdeBorda },
  pilulaTexto: { fontSize: 14, color: cor.texto },
  pilulaTextoAtiva: { color: cor.verdeEscuro, fontWeight: '600' },
});

export type AbaApp = 'lista' | 'sugestoes' | 'onde';

const ICONES: Record<AbaApp, (c: string) => ReactNode> = {
  lista: (c) => <Path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke={c} strokeWidth={2} strokeLinecap="round" />,
  sugestoes: (c) => (
    <Path d="m12 3 2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8 9.5 8z" stroke={c} strokeWidth={2} strokeLinejoin="round" fill="none" />
  ),
  onde: (c) => (
    <>
      <Path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" stroke={c} strokeWidth={2} strokeLinejoin="round" fill="none" />
      <Circle cx={12} cy={10} r={2.5} stroke={c} strokeWidth={2} fill="none" />
    </>
  ),
};

/** Abas de baixo: Lista, Sugestões e Mercados. */
export function Abas({ atual, ir }: { atual: AbaApp; ir: (a: AbaApp) => void }) {
  const abas: { id: AbaApp; texto: string }[] = [
    { id: 'lista', texto: 'Lista' },
    { id: 'sugestoes', texto: 'Sugestões' },
    { id: 'onde', texto: 'Mercados' },
  ];
  return (
    <View style={s.abas} accessibilityRole="tablist">
      {abas.map((a) => {
        const ativa = a.id === atual;
        const c = ativa ? cor.verde : cor.suave;
        return (
          <Pressable
            key={a.id}
            onPress={() => ir(a.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativa }}
            style={{ flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 12, gap: 3 }}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24">{ICONES[a.id](c)}</Svg>
            <Text style={{ fontSize: 12, fontWeight: ativa ? '700' : '400', color: c }}>{a.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Marca: etiqueta de preço com ✓ (o mesmo desenho do ícone) + "cotei". */
export function Logo({ tamanho = 28 }: { tamanho?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityRole="header" accessibilityLabel="Cotei">
      <Svg width={tamanho} height={tamanho} viewBox="0 0 24 24">
        <Path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" stroke={cor.verde} strokeWidth={2} strokeLinejoin="round" fill="none" />
        <Path d="m7.5 9.5 2 2 4-4" stroke={cor.verde} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      <Text style={{ fontFamily: fonteTitulo, fontSize: tamanho, color: cor.verde, letterSpacing: -0.3 }}>cotei</Text>
    </View>
  );
}

/** Botão redondinho (pílula) que liga/desliga. */
export function Pilula({ texto, ativa, onPress, rotulo }: { texto: string; ativa?: boolean; onPress: () => void; rotulo?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!ativa }}
      accessibilityLabel={rotulo}
      style={[s.pilula, ativa && s.pilulaAtiva]}
    >
      <Text style={[s.pilulaTexto, ativa && s.pilulaTextoAtiva]}>{texto}</Text>
    </Pressable>
  );
}

/** Selo redondo com as iniciais da rede. */
export function SeloRede({ rede, tamanho = 34 }: { rede: string; tamanho?: number }) {
  return (
    <View style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2, backgroundColor: cor.cinza, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: cor.texto, fontWeight: '700', fontSize: 12 }}>{rede.slice(0, 2).toUpperCase()}</Text>
    </View>
  );
}

/** Número em destaque com legenda pequena (ex.: 12 itens na lista). */
export function Numero({ valor, legenda, destaque }: { valor: string; legenda: string; destaque?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: cor.cartao, borderRadius: 12, borderWidth: 1, borderColor: cor.linha, paddingVertical: 8, paddingHorizontal: 10 }}>
      <Text style={{ fontSize: 18, fontWeight: '700', color: destaque ? cor.verde : cor.texto }}>{valor}</Text>
      <Text style={{ fontSize: 11, color: cor.suave }}>{legenda}</Text>
    </View>
  );
}

/** Título da tela com uma linha de apoio. */
export function Faixa({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={s.titulo} accessibilityRole="header">{titulo}</Text>
      {sub ? <Text style={s.suave}>{sub}</Text> : null}
    </View>
  );
}
