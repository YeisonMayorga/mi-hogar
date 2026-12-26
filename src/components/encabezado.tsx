import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Cifra } from '@/components/cifra';
import { Icono, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { ANCHO_MAXIMO, colores, degradados, fuentes, radios } from '@/lib/tema';

// Cuánto se monta el contenido sobre el fondo oscuro
export const SOLAPE = 28;

type Props = {
  titulo: string;
  subtitulo?: string;
  // Para pantallas sin barra de título propia
  onVolver?: () => void;
  accion?: ReactNode;
  etiqueta: string;
  valor: number | undefined;
  formato?: (valor: number) => string;
  children?: ReactNode;
};

export function Encabezado({
  titulo,
  subtitulo,
  onVolver,
  accion,
  etiqueta,
  valor,
  formato,
  children,
}: Props) {
  return (
    <LinearGradient
      colors={degradados.noche}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 1, y: 1.2 }}
      style={styles.fondo}
    >
      <Adorno />
      <Animated.View entering={FadeInDown.duration(450)} style={styles.centro}>
        <View style={styles.superior}>
          {onVolver && <BotonRedondo icono="arrow-back" etiqueta="Volver" onPress={onVolver} />}
          <View style={styles.titulos}>
            <Text accessibilityRole="header" style={styles.titulo}>
              {titulo}
            </Text>
            {subtitulo && <Text style={styles.subtitulo}>{subtitulo}</Text>}
          </View>
          {accion}
        </View>
        <View>
          <Text accessibilityLiveRegion="polite" style={styles.etiqueta}>
            {etiqueta}
          </Text>
          <Cifra valor={valor} formato={formato} />
        </View>
        {children && <View style={styles.indicadores}>{children}</View>}
      </Animated.View>
    </LinearGradient>
  );
}

export function Adorno() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.circulo, styles.circuloGrande]} />
      <View style={[styles.circulo, styles.circuloDorado]} />
    </View>
  );
}

export function Indicador({
  icono,
  etiqueta,
  valor,
}: {
  icono: NombreIcono;
  etiqueta: string;
  valor: string | undefined;
}) {
  return (
    <View style={styles.indicador}>
      <Icono nombre={icono} color={colores.dorado} tamano={18} />
      <View style={styles.titulos}>
        <Text style={styles.etiquetaIndicador}>{etiqueta}</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.valorIndicador}>
          {valor ?? '· · ·'}
        </Text>
      </View>
    </View>
  );
}

export function BotonRedondo({
  icono,
  etiqueta,
  onPress,
}: {
  icono: NombreIcono;
  etiqueta: string;
  onPress: () => void;
}) {
  return (
    <Presionable
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      escala={0.9}
      onPress={onPress}
      style={styles.redondo}
    >
      <Icono nombre={icono} color={colores.claro} />
    </Presionable>
  );
}

const styles = StyleSheet.create({
  fondo: {
    overflow: 'hidden',
    paddingTop: 12,
    paddingBottom: SOLAPE + 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: radios.hoja,
    borderBottomRightRadius: radios.hoja,
  },
  centro: {
    width: '100%',
    maxWidth: ANCHO_MAXIMO - 40,
    alignSelf: 'center',
    gap: 18,
  },
  superior: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  titulos: {
    flex: 1,
  },
  titulo: {
    fontFamily: fuentes.titular,
    fontSize: 22,
    color: colores.claro,
  },
  subtitulo: {
    fontFamily: fuentes.media,
    fontSize: 14,
    color: colores.dorado,
  },
  etiqueta: {
    fontFamily: fuentes.media,
    fontSize: 14,
    color: colores.claroSuave,
  },
  indicadores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  indicador: {
    flexGrow: 1,
    flexBasis: 130,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: colores.velo,
  },
  etiquetaIndicador: {
    fontFamily: fuentes.media,
    fontSize: 12,
    color: colores.claroSuave,
  },
  valorIndicador: {
    fontFamily: fuentes.negrita,
    fontSize: 15,
    color: colores.claro,
  },
  redondo: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colores.velo,
  },
  circulo: {
    position: 'absolute',
    borderRadius: radios.pildora,
  },
  circuloGrande: {
    top: -110,
    right: -70,
    width: 260,
    height: 260,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  circuloDorado: {
    top: -75,
    right: -35,
    width: 190,
    height: 190,
    borderWidth: 1.5,
    borderColor: 'rgba(240, 198, 116, 0.28)',
  },
});
