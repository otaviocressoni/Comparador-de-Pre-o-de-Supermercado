import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { amareloMoeda, marca, slogan, verdeMarca } from './marca';

/** Quanto dura a animação de abertura (ms). */
export const DURACAO_ABERTURA = 2000;

const [mx, my] = marca.viewBox.split(' ').map(Number);

/**
 * Tela de abertura: o carrinho passa puxando o nome "cotei" e a moedinha cai no pingo do "i".
 * Fica por cima do app e some quando a animação terminou E o app está pronto.
 */
export default function Abertura({ pronto, aoTerminar }: { pronto: boolean; aoTerminar: () => void }) {
  const { width: tela } = useWindowDimensions();
  const larg = Math.min(tela * 0.62, 280);
  const k = larg / marca.largura;
  const alt = marca.altura * k;
  const esq = (tela - larg) / 2;
  const carrinho = alt * 0.95;

  const anda = useRef(new Animated.Value(0)).current;
  const pula = useRef(new Animated.Value(0)).current;
  const moeda = useRef(new Animated.Value(0)).current;
  const frase = useRef(new Animated.Value(0)).current;
  const some = useRef(new Animated.Value(1)).current;
  const [animou, setAnimou] = useState(false);

  useEffect(() => {
    const bob = Animated.loop(
      Animated.sequence([
        Animated.timing(pula, { toValue: 1, duration: 130, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pula, { toValue: 0, duration: 130, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
      { iterations: 5 },
    );
    const tudo = Animated.parallel([
      bob,
      Animated.timing(anda, { toValue: 1, duration: 1300, easing: Easing.bezier(0.45, 0.05, 0.4, 1), useNativeDriver: true }),
      Animated.timing(moeda, { toValue: 1, duration: 420, delay: 1250, easing: Easing.bezier(0.3, 1.6, 0.5, 1), useNativeDriver: true }),
      Animated.timing(frase, { toValue: 1, duration: 400, delay: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]);
    tudo.start();
    const t = setTimeout(() => setAnimou(true), DURACAO_ABERTURA);
    return () => { clearTimeout(t); tudo.stop(); };
  }, []);

  useEffect(() => {
    if (!animou || !pronto) return;
    Animated.timing(some, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => aoTerminar());
  }, [animou, pronto]);

  // Posição da moedinha em pixels, dentro do palco.
  const r = marca.moeda.r * k;
  const mxPx = esq + (marca.moeda.cx - mx) * k;
  const myPx = (marca.moeda.cy - my) * k;
  const fraseLarg = larg * 1.05;
  const fraseAlt = (slogan.altura / slogan.largura) * fraseLarg;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.fundo, { opacity: some }]} accessible accessibilityLabel="Cotei: compare o mercado antes de sair">
      <View style={{ width: tela, height: alt }}>
        <Svg width={larg} height={alt} viewBox={marca.viewBox} style={{ position: 'absolute', left: esq, top: 0 }}>
          <Path d={marca.d} fill="#fff" />
        </Svg>
        {/* Carrinho + "cortina" verde que esconde o nome à frente dele. */}
        <Animated.View
          style={[s.grupo, {
            top: alt - carrinho * 0.86,
            transform: [{ translateX: anda.interpolate({ inputRange: [0, 1], outputRange: [-carrinho, tela + 10] }) }],
          }]}
        >
          <View style={[s.cortina, { left: carrinho * 0.15, width: tela + carrinho, height: alt + carrinho, top: -alt }]} />
          <Animated.View
            style={{
              transform: [
                { translateY: pula.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
                { rotate: pula.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) },
              ],
            }}
          >
            <Svg width={carrinho} height={carrinho} viewBox="0 0 100 100">
              <Path d="M8 22 H20 L29 62 H72 L82 32 H24" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
              <Circle cx={35} cy={76} r={7} fill="#fff" />
              <Circle cx={66} cy={76} r={7} fill="#fff" />
            </Svg>
          </Animated.View>
        </Animated.View>
        <Animated.View
          style={{
            position: 'absolute', left: mxPx - r, top: myPx - r, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: amareloMoeda,
            opacity: moeda.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateY: moeda.interpolate({ inputRange: [0, 1], outputRange: [-140, 0] }) },
              { scale: moeda.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
            ],
          }}
        />
      </View>
      <Animated.View
        style={{
          marginTop: alt * 0.35,
          opacity: frase.interpolate({ inputRange: [0, 1], outputRange: [0, 0.88] }),
          transform: [{ translateY: frase.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        }}
      >
        <Svg width={fraseLarg} height={fraseAlt} viewBox={slogan.viewBox}>
          <Path d={slogan.d} fill="#fff" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  fundo: { backgroundColor: verdeMarca, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  grupo: { position: 'absolute', left: 0 },
  cortina: { position: 'absolute', backgroundColor: verdeMarca },
});
