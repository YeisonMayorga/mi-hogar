import { StyleSheet, Text } from 'react-native';

import { Icono, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { colores, fuentes, radios } from '@/lib/tema';

type Props = {
  titulo: string;
  onPress: () => void;
  icono?: NombreIcono;
  // Sin fondo, para acciones secundarias
  plano?: boolean;
  peligro?: boolean;
};

export function BotonTexto({ titulo, onPress, icono, plano = false, peligro = false }: Props) {
  const color = peligro ? colores.negativo : colores.primario;
  return (
    <Presionable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      onPress={onPress}
      style={[styles.boton, peligro && styles.peligro, plano && styles.plano]}
    >
      {icono && <Icono nombre={icono} color={color} tamano={20} />}
      <Text style={[styles.texto, { color }]}>{titulo}</Text>
    </Presionable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radios.campo,
    backgroundColor: colores.primarioSuave,
  },
  peligro: {
    backgroundColor: colores.negativoSuave,
  },
  plano: {
    backgroundColor: 'transparent',
  },
  texto: {
    flexShrink: 1,
    fontFamily: fuentes.negrita,
    fontSize: 15,
    textAlign: 'center',
  },
});
