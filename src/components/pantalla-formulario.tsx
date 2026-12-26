import { useIsFocused } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Adorno } from '@/components/encabezado';
import { Icono } from '@/components/icono';
import { ANCHO_MAXIMO, colores, degradados, fuentes, radios } from '@/lib/tema';

type Props = {
  // Con título ocupa toda la pantalla con el logo; sin él usa el encabezado de navegación
  titulo?: string;
  subtitulo?: string;
  error?: string;
  children: ReactNode;
};

export function PantallaFormulario({ titulo, subtitulo, error, children }: Props) {
  const insets = useSafeAreaInsets();
  const altoEncabezado = useHeaderHeight();
  const alFrente = useIsFocused();

  const campos = (
    <>
      {error && (
        <Animated.View entering={FadeInDown.duration(250)} style={styles.error}>
          <Icono nombre="error-outline" color={colores.negativo} />
          <Text accessibilityLiveRegion="polite" style={styles.textoError}>
            {error}
          </Text>
        </Animated.View>
      )}
      {children}
    </>
  );

  if (!titulo) {
    return (
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={altoEncabezado}
        style={styles.pantalla}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.contenido, { paddingBottom: insets.bottom + 28 }]}
          showsVerticalScrollIndicator={false}
        >
          {campos}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <LinearGradient
      colors={degradados.noche}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.portada, { paddingTop: insets.top }]}
    >
      {alFrente && <StatusBar style="light" />}
      <Adorno />
      <KeyboardAvoidingView behavior="padding" style={styles.portada}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.contenidoPortada}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.marca}>
            <Animated.View entering={ZoomIn.duration(450)}>
              <Image
                accessible={false}
                source={require('../../assets/android-icon-foreground.png')}
                style={styles.logo}
              />
            </Animated.View>
            <Text accessibilityRole="header" style={styles.titulo}>
              {titulo}
            </Text>
            {subtitulo && <Text style={styles.subtitulo}>{subtitulo}</Text>}
          </View>
          <Animated.View
            entering={FadeInDown.duration(450)}
            style={[styles.hoja, { paddingBottom: insets.bottom + 24 }]}
          >
            <View style={styles.camposHoja}>{campos}</View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  contenido: {
    width: '100%',
    maxWidth: ANCHO_MAXIMO,
    alignSelf: 'center',
    flexGrow: 1,
    gap: 20,
    padding: 20,
  },
  portada: {
    flex: 1,
  },
  contenidoPortada: {
    flexGrow: 1,
  },
  marca: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 28,
  },
  logo: {
    width: 132,
    height: 132,
  },
  titulo: {
    fontFamily: fuentes.titular,
    fontSize: 30,
    letterSpacing: -0.5,
    textAlign: 'center',
    color: colores.claro,
  },
  subtitulo: {
    marginTop: 4,
    fontFamily: fuentes.media,
    fontSize: 15,
    textAlign: 'center',
    color: colores.claroSuave,
  },
  hoja: {
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: radios.hoja,
    borderTopRightRadius: radios.hoja,
    backgroundColor: colores.superficie,
  },
  camposHoja: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 18,
  },
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radios.campo,
    backgroundColor: colores.negativoSuave,
  },
  textoError: {
    flex: 1,
    fontFamily: fuentes.seminegrita,
    fontSize: 14,
    color: colores.negativo,
  },
});
