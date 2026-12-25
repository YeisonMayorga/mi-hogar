import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { mensajeErrorAuth } from '@/lib/errores-auth';
import { supabase } from '@/lib/supabase';

export default function Principal() {
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    // "local" cierra la sesión solo en este celular
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      setSaliendo(false);
      Alert.alert('No se pudo cerrar la sesión', mensajeErrorAuth(error));
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Pantalla principal</Text>
      <Boton titulo="Salir" onPress={salir} cargando={saliendo} />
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
});
