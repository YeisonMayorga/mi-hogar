import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Icono, type NombreIcono } from '@/components/icono';
import { colores, estilosTono, fuentes, radios, sombras, type Tono } from '@/lib/tema';

type TarjetaProps = {
  titulo?: string;
  icono?: NombreIcono;
  // Posición en la pantalla: las de abajo entran un poco después
  orden?: number;
  children: ReactNode;
};

export function Tarjeta({ titulo, icono, orden = 0, children }: TarjetaProps) {
  return (
    <Animated.View entering={FadeInDown.duration(380).delay(orden * 70)} style={styles.tarjeta}>
      {titulo && (
        <View style={styles.encabezado}>
          {icono && <Icono nombre={icono} tamano={20} />}
          <Text accessibilityRole="header" style={styles.titulo}>
            {titulo}
          </Text>
        </View>
      )}
      {children}
    </Animated.View>
  );
}

export function Dato({
  etiqueta,
  valor,
  tono = 'normal',
}: {
  etiqueta: string;
  valor: string;
  tono?: Tono;
}) {
  return (
    <View style={styles.dato}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={[styles.valor, estilosTono[tono]]}>{valor}</Text>
    </View>
  );
}

export function Nota({ children }: { children: ReactNode }) {
  return <Text style={styles.nota}>{children}</Text>;
}

export function Vacio({ icono, children }: { icono: NombreIcono; children: ReactNode }) {
  return (
    <View style={styles.vacio}>
      <View style={styles.circulo}>
        <Icono nombre={icono} tamano={30} />
      </View>
      <Text style={[styles.nota, styles.textoVacio]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    gap: 12,
    padding: 18,
    borderRadius: radios.tarjeta,
    backgroundColor: colores.superficie,
    boxShadow: sombras.tarjeta,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titulo: {
    flex: 1,
    fontFamily: fuentes.negrita,
    fontSize: 17,
    color: colores.texto,
  },
  dato: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  etiqueta: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 110,
    fontFamily: fuentes.media,
    fontSize: 15,
    color: colores.textoSuave,
  },
  valor: {
    fontFamily: fuentes.negrita,
    fontSize: 16,
  },
  nota: {
    fontFamily: fuentes.normal,
    fontSize: 14,
    lineHeight: 20,
    color: colores.textoSuave,
  },
  vacio: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  circulo: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: colores.primarioSuave,
  },
  textoVacio: {
    textAlign: 'center',
  },
});
