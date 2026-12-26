import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Image, StyleSheet } from 'react-native';

import { Adorno } from '@/components/encabezado';
import { colores, degradados } from '@/lib/tema';

export function PantallaCarga() {
  return (
    <LinearGradient
      colors={degradados.noche}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.pantalla}
    >
      <StatusBar style="light" />
      <Adorno />
      <Image
        accessible={false}
        source={require('../../assets/android-icon-foreground.png')}
        style={styles.logo}
      />
      <ActivityIndicator accessibilityLabel="Cargando" size="large" color={colores.dorado} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 180,
  },
});
