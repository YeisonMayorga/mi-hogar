import { LinearGradient } from 'expo-linear-gradient';
import { useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Icono, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { colores, degradados, fuentes, radios, sombras } from '@/lib/tema';

type Props = {
  titulo: string;
  onPress: () => void;
  cargando?: boolean;
  icono?: NombreIcono;
  peligro?: boolean;
};

const ESPERA_ENTRE_TOQUES_MS = 600;

export function Boton({ titulo, onPress, cargando = false, icono, peligro = false }: Props) {
  const ultimoToque = useRef(0);

  // Un doble toque puede llegar antes de que el botón alcance a bloquearse
  function alTocar() {
    const ahora = Date.now();
    if (Math.abs(ahora - ultimoToque.current) < ESPERA_ENTRE_TOQUES_MS) return;
    ultimoToque.current = ahora;
    onPress();
  }

  return (
    <Presionable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: cargando, busy: cargando }}
      disabled={cargando}
      onPress={alTocar}
      style={[styles.boton, peligro && styles.peligro]}
    >
      <LinearGradient
        colors={peligro ? degradados.peligro : degradados.boton}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.fondo, cargando && styles.atenuado]}
      >
        {cargando ? (
          <ActivityIndicator color={colores.claro} />
        ) : (
          <>
            {icono && <Icono nombre={icono} color={colores.claro} />}
            <Text style={styles.texto}>{titulo}</Text>
          </>
        )}
      </LinearGradient>
    </Presionable>
  );
}

const styles = StyleSheet.create({
  boton: {
    borderRadius: radios.campo + 2,
    boxShadow: sombras.boton,
  },
  peligro: {
    boxShadow: sombras.peligro,
  },
  fondo: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: radios.campo + 2,
  },
  atenuado: {
    opacity: 0.75,
  },
  texto: {
    flexShrink: 1,
    fontFamily: fuentes.negrita,
    fontSize: 16,
    textAlign: 'center',
    color: colores.claro,
  },
});
