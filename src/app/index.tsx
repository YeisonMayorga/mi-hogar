import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { useBloqueo } from '@/lib/bloqueo';
import { cerrarSesion } from '@/lib/sesion';

export default function Principal() {
  const { tienePin, quitarPin } = useBloqueo();
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    try {
      await cerrarSesion();
    } catch {
      setSaliendo(false);
      Alert.alert('No se pudo cerrar la sesión', 'Intenta de nuevo.');
    }
  }

  function confirmarQuitar() {
    Alert.alert('¿Quitar el PIN?', 'La app se abrirá sin pedir PIN ni huella.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () => {
          quitarPin().catch(() => {
            Alert.alert('No se pudo quitar el PIN', 'Intenta de nuevo.');
          });
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Pantalla principal</Text>
      <BotonTexto
        titulo={tienePin ? 'Cambiar PIN' : 'Crear PIN'}
        onPress={() => router.push('/pin')}
      />
      {tienePin && <BotonTexto titulo="Quitar PIN" onPress={confirmarQuitar} />}
      <Boton titulo="Salir" onPress={salir} cargando={saliendo} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: '#fff',
  },
  titulo: {
    fontSize: 28,
    fontWeight: '600',
  },
});
