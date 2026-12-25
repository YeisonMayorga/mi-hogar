import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  titulo: string;
  onPress: () => void;
  cargando?: boolean;
};

export function Boton({ titulo, onPress, cargando = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: cargando, busy: cargando }}
      disabled={cargando}
      onPress={onPress}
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
