import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { formatoPesos } from '@/lib/dinero';
import { colores, fuentes } from '@/lib/tema';

const DURACION_MS = 700;

function useConteo(valor: number) {
  const sinMovimiento = useReducedMotion();
  const actual = useRef(0);
  const [mostrado, setMostrado] = useState(0);

  useEffect(() => {
    if (sinMovimiento) return;
    const origen = actual.current;
    const inicio = Date.now();
    let cuadro = requestAnimationFrame(function avanzar() {
      const avance = Math.min((Date.now() - inicio) / DURACION_MS, 1);
      actual.current = avance === 1 ? valor : origen + (valor - origen) * (1 - (1 - avance) ** 3);
      setMostrado(actual.current);
      if (avance < 1) cuadro = requestAnimationFrame(avanzar);
    });
    return () => cancelAnimationFrame(cuadro);
  }, [valor, sinMovimiento]);

  return sinMovimiento ? valor : mostrado;
}

type Props = {
  // Sin valor mientras carga
  valor: number | undefined;
  formato?: (valor: number) => string;
};

// Cifra principal sobre el fondo oscuro: cuenta hasta llegar al valor
export function Cifra({ valor, formato = formatoPesos }: Props) {
  const mostrado = useConteo(valor ?? 0);
  return (
    <Text
      accessibilityLabel={valor === undefined ? 'Sin datos todavía' : formato(valor)}
      adjustsFontSizeToFit
      numberOfLines={1}
      style={styles.cifra}
    >
      {valor === undefined ? '· · ·' : formato(mostrado)}
    </Text>
  );
}

const styles = StyleSheet.create({
  cifra: {
    fontFamily: fuentes.titular,
    fontSize: 40,
    letterSpacing: -1,
    color: colores.claro,
  },
});
