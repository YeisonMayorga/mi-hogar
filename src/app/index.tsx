import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSesion } from '@/lib/sesion';

export default function Principal() {
  const { salir } = useSesion();

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Pantalla principal</Text>
      <Pressable accessibilityRole="button" style={styles.boton} onPress={salir}>
        <Text style={styles.textoBoton}>Salir</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    padding: 24,
    backgroundColor: '#fff',
  },
  titulo: {
    fontSize: 28,
    fontWeight: '600',
  },
  boton: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 32,
    borderRadius: 8,
    backgroundColor: '#1D4ED8',
  },
  textoBoton: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
