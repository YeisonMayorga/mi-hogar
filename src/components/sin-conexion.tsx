import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonSalir } from '@/components/boton-salir';
import { colores } from '@/lib/colores';
import { mensajeError } from '@/lib/errores';

export function SinConexion({ error, onReintentar }: { error: unknown; onReintentar: () => void }) {
  return (
    <View style={styles.pantalla}>
      <Text accessibilityRole="header" style={styles.titulo}>
        No se pudo cargar tu hogar
      </Text>
      <Text style={styles.texto}>{mensajeError(error)}</Text>
      <Boton titulo="Reintentar" onPress={onReintentar} />
      <BotonSalir />
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: '#fff',
  },
  titulo: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    color: colores.texto,
  },
  texto: {
    fontSize: 16,
    textAlign: 'center',
    color: colores.textoSuave,
  },
});
