import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icono, InsigniaIcono, InsigniaPersona, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { colores, estilosTono, fuentes, type Tono } from '@/lib/tema';

type Props = {
  titulo: string;
  detalle?: string;
  valor?: string;
  tono?: Tono;
  icono?: NombreIcono;
  // Muestra las iniciales en lugar de un ícono
  persona?: string;
  // Algo que va debajo del texto, como una barra de avance
  children?: ReactNode;
  onPress?: () => void;
  onBorrar?: () => void;
};

export function Fila({
  titulo,
  detalle,
  valor,
  tono = 'normal',
  icono,
  persona,
  children,
  onPress,
  onBorrar,
}: Props) {
  const contenido = (
    <>
      {icono && <InsigniaIcono nombre={icono} tono={tono} />}
      {persona && <InsigniaPersona nombre={persona} />}
      <View style={styles.centro}>
        <View style={styles.textos}>
          <View style={styles.izquierda}>
            <Text style={styles.titulo}>{titulo}</Text>
            {detalle && <Text style={styles.detalle}>{detalle}</Text>}
          </View>
          {valor && <Text style={[styles.valor, estilosTono[tono]]}>{valor}</Text>}
        </View>
        {children}
      </View>
      {/* Con botón de borrar, tocar la fila cambia algo aquí mismo y no abre otra pantalla */}
      {onPress && !onBorrar && (
        <Icono nombre="chevron-right" color={colores.bordeCampo} tamano={20} />
      )}
    </>
  );

  return (
    <View style={styles.fila}>
      {onPress ? (
        <Presionable
          accessibilityRole="button"
          escala={0.98}
          onPress={onPress}
          style={styles.contenido}
        >
          {contenido}
        </Presionable>
      ) : (
        <View style={styles.contenido}>{contenido}</View>
      )}
      {onBorrar && (
        <Presionable
          accessibilityRole="button"
          accessibilityLabel={`Borrar ${titulo}`}
          onPress={onBorrar}
          style={styles.borrar}
        >
          <Icono nombre="delete-outline" color={colores.negativo} />
        </Presionable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colores.borde,
  },
  contenido: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
  },
  centro: {
    flex: 1,
    gap: 8,
  },
  // Si el valor no cabe al lado, baja a la línea siguiente
  textos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 10,
    rowGap: 2,
  },
  izquierda: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 90,
    gap: 2,
  },
  titulo: {
    fontFamily: fuentes.seminegrita,
    fontSize: 15,
    color: colores.texto,
  },
  detalle: {
    fontFamily: fuentes.normal,
    fontSize: 13,
    lineHeight: 19,
    color: colores.textoSuave,
  },
  valor: {
    fontFamily: fuentes.negrita,
    fontSize: 15,
  },
  borrar: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginRight: -12,
  },
});
