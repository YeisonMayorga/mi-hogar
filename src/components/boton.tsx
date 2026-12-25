import { useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  titulo: string;
  onPress: () => void;
  cargando?: boolean;
};

const ESPERA_ENTRE_TOQUES_MS = 600;

export function Boton({ titulo, onPress, cargando = false }: Props) {
  const ultimoToque = useRef(0);

  // Un doble toque puede llegar antes de que el botón alcance a bloquearse
  function alTocar() {
    const ahora = Date.now();
    if (Math.abs(ahora - ultimoToque.current) < ESPERA_ENTRE_TOQUES_MS) return;
    ultimoToque.current = ahora;
    onPress();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: cargando, busy: cargando }}
      disabled={cargando}
      onPress={alTocar}
      style={({ pressed }) => [styles.boton, (pressed || cargando) && styles.atenuado]}
    >
      {cargando ? <ActivityIndicator color="#fff" /> : <Text style={styles.texto}>{titulo}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    borderRadius: 8,
    backgroundColor: '#1D4ED8',
  },
  atenuado: {
    opacity: 0.7,
  },
  texto: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
