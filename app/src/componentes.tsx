import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text as RNText, TextInput as RNTextInput, View, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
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
  cartao: { backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.linha, borderRadius: 14 },
  entrada: {
    borderWidth: 1, borderColor: cor.borda, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, color: cor.texto, backgroundColor: cor.cartao,
  },
  botao: { minHeight: 56, borderRadius: 14, backgroundColor: cor.verde, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  botaoDesativado: { backgroundColor: '#8FB7A0' },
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
});
