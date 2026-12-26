import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { colores, radios, sombras } from '@/lib/tema';

// Tarjeta centrada sobre la pantalla oscurecida. Se cierra al tocar fuera o con el botón atrás
export function Ventana({ onCerrar, children }: { onCerrar: () => void; children: ReactNode }) {
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <View style={styles.telon}>
        <Pressable accessible={false} onPress={onCerrar} style={StyleSheet.absoluteFill} />
        <Animated.View
          accessibilityViewIsModal
          entering={ZoomIn.duration(220)}
          style={styles.ventana}
        >
          <ScrollView contentContainerStyle={styles.contenido} style={styles.desplazable}>
            {children}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  telon: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colores.telon,
  },
  ventana: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '88%',
    borderRadius: radios.tarjeta,
    backgroundColor: colores.superficie,
    boxShadow: sombras.tarjeta,
  },
  desplazable: {
    flexGrow: 0,
  },
  contenido: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
});
