import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SOLAPE } from '@/components/encabezado';
import { ANCHO_MAXIMO, colores } from '@/lib/tema';

type Props = {
  // Va de borde a borde, detrás de la primera tarjeta
  encabezado?: ReactNode;
  children: ReactNode;
};

export function Pantalla({ encabezado, children }: Props) {
  const cliente = useQueryClient();
  const insets = useSafeAreaInsets();
  const [refrescando, setRefrescando] = useState(false);

  async function refrescar() {
    setRefrescando(true);
    await cliente.refetchQueries({ type: 'active' });
    setRefrescando(false);
  }

  return (
    <View style={styles.fondo}>
      {/* La hora y la batería siempre quedan sobre el fondo oscuro, aunque se desplace */}
      {encabezado && <View style={[styles.barra, { height: insets.top }]} />}
      <ScrollView
        contentContainerStyle={{ paddingBottom: (encabezado ? 0 : insets.bottom) + 28 }}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colores.primario]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {encabezado}
        <View style={[styles.contenido, encabezado ? styles.solapado : null]}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  barra: {
    backgroundColor: colores.tinta,
  },
  contenido: {
    width: '100%',
    maxWidth: ANCHO_MAXIMO,
    alignSelf: 'center',
    gap: 16,
    padding: 16,
  },
  solapado: {
    marginTop: -SOLAPE,
    paddingTop: 0,
  },
});
