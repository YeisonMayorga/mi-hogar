import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icono } from '@/components/icono';
import { colores, fuentes, radios } from '@/lib/tema';

type Props = {
  etiqueta: string;
  error?: string;
  children: ReactNode;
};

export function Campo({ etiqueta, error, children }: Props) {
  return (
    <View style={styles.campo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      {children}
      {error && (
        <View style={styles.filaError}>
          <Icono nombre="error-outline" color={colores.negativo} tamano={16} />
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        </View>
      )}
    </View>
  );
}

type EntradaProps = Omit<ComponentProps<typeof TextInput>, 'style'> & {
  conError?: boolean;
};

// Resalta el borde al escribir y deja ver las claves ocultas
export function Entrada({ conError, secureTextEntry, onFocus, onBlur, ...props }: EntradaProps) {
  const [enfocada, setEnfocada] = useState(false);
  const [visible, setVisible] = useState(false);

  return (
    <View
      style={[
        estilosEntrada.caja,
        enfocada && estilosEntrada.enfocada,
        conError && estilosEntrada.conError,
      ]}
    >
      <TextInput
        placeholderTextColor={colores.textoSuave}
        {...props}
        secureTextEntry={secureTextEntry && !visible}
        onFocus={(evento) => {
          setEnfocada(true);
          onFocus?.(evento);
        }}
        onBlur={(evento) => {
          setEnfocada(false);
          onBlur?.(evento);
        }}
        style={[estilosEntrada.texto, styles.entrada]}
      />
      {secureTextEntry && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Ocultar lo escrito' : 'Mostrar lo escrito'}
          onPress={() => setVisible((previo) => !previo)}
          style={styles.ojo}
        >
          <Icono nombre={visible ? 'visibility-off' : 'visibility'} color={colores.textoSuave} />
        </Pressable>
      )}
    </View>
  );
}

export const estilosEntrada = StyleSheet.create({
  caja: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colores.bordeCampo,
    borderRadius: radios.campo,
    backgroundColor: colores.superficie,
  },
  enfocada: {
    borderColor: colores.primario,
    boxShadow: '0px 0px 0px 4px rgba(29, 78, 216, 0.12)',
  },
  conError: {
    borderColor: colores.negativo,
  },
  texto: {
    fontFamily: fuentes.seminegrita,
    fontSize: 16,
    color: colores.texto,
  },
});

const styles = StyleSheet.create({
  campo: {
    gap: 8,
  },
  etiqueta: {
    fontFamily: fuentes.seminegrita,
    fontSize: 14,
    color: colores.texto,
  },
  filaError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  error: {
    flex: 1,
    fontFamily: fuentes.media,
    fontSize: 14,
    color: colores.negativo,
  },
  entrada: {
    flex: 1,
    minWidth: 0,
    minHeight: 51,
    paddingHorizontal: 16,
  },
  ojo: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
