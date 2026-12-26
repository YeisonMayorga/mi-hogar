import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonSalir } from '@/components/boton-salir';
import { Vacio } from '@/components/tarjeta';
import { mensajeError } from '@/lib/errores';
import { colores, fuentes } from '@/lib/tema';

export function SinConexion({ error, onReintentar }: { error: unknown; onReintentar: () => void }) {
  return (
    <View style={styles.pantalla}>
      <View style={styles.contenido}>
        <Text accessibilityRole="header" style={styles.titulo}>
          No se pudo cargar tu hogar
        </Text>
        <Vacio icono="cloud-off">{mensajeError(error)}</Vacio>
        <Boton titulo="Reintentar" icono="refresh" onPress={onReintentar} />
        <BotonSalir />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colores.fondo,
  },
  contenido: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 16,
  },
  titulo: {
    fontFamily: fuentes.titular,
    fontSize: 24,
    textAlign: 'center',
    color: colores.texto,
  },
});
