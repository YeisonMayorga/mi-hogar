import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BotonTexto } from '@/components/boton-texto';
import { Icono, type NombreIcono } from '@/components/icono';
import { Presionable } from '@/components/presionable';
import { Ventana } from '@/components/ventana';
import { semanasDelMes } from '@/lib/calculos';
import { aFechaIso, deFechaIso, formatoFecha, hoy, nombreMes } from '@/lib/fechas';
import { colores, fuentes } from '@/lib/tema';

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const ESCALA_MAXIMA = 1.2;

type Props = {
  valor: string;
  minima?: Date;
  maxima?: Date;
  onElegir: (fecha: string) => void;
  onCerrar: () => void;
};

export function Calendario({ valor, minima, maxima, onElegir, onCerrar }: Props) {
  const [mes, setMes] = useState(() => {
    const inicial = valor ? deFechaIso(valor) : new Date();
    return new Date(inicial.getFullYear(), inicial.getMonth(), 1);
  });
  const desde = minima && aFechaIso(minima);
  const hasta = maxima && aFechaIso(maxima);
  const permitida = (fecha: string) => (!desde || fecha >= desde) && (!hasta || fecha <= hasta);

  const mover = (meses: number) =>
    setMes((previo) => new Date(previo.getFullYear(), previo.getMonth() + meses, 1));

  function flecha(icono: NombreIcono, etiqueta: string, meses: number) {
    return (
      <Presionable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        escala={0.9}
        onPress={() => mover(meses)}
        style={styles.flecha}
      >
        <Icono nombre={icono} />
      </Presionable>
    );
  }

  function dia(fecha: string | null, posicion: number) {
    if (!fecha) return <View key={posicion} style={styles.celda} />;
    const elegido = fecha === valor;
    const activo = permitida(fecha);
    return (
      <Presionable
        key={posicion}
        accessibilityRole="button"
        accessibilityLabel={formatoFecha(fecha)}
        accessibilityState={{ selected: elegido, disabled: !activo }}
        disabled={!activo}
        onPress={() => onElegir(fecha)}
        style={[styles.celda, fecha === hoy() && styles.hoy, elegido && styles.elegido]}
      >
        <Text
          maxFontSizeMultiplier={ESCALA_MAXIMA}
          style={[styles.dia, !activo && styles.inactivo, elegido && styles.textoElegido]}
        >
          {deFechaIso(fecha).getDate()}
        </Text>
      </Presionable>
    );
  }

  return (
    <Ventana onCerrar={onCerrar}>
      <View style={styles.fila}>
        {flecha('keyboard-double-arrow-left', 'Año anterior', -12)}
        {flecha('chevron-left', 'Mes anterior', -1)}
        <Text
          accessibilityLiveRegion="polite"
          adjustsFontSizeToFit
          numberOfLines={1}
          style={styles.mes}
        >
          {nombreMes(mes)}
        </Text>
        {flecha('chevron-right', 'Mes siguiente', 1)}
        {flecha('keyboard-double-arrow-right', 'Año siguiente', 12)}
      </View>
      <View style={styles.fila}>
        {DIAS.map((letra) => (
          <Text key={letra} maxFontSizeMultiplier={ESCALA_MAXIMA} style={styles.letra}>
            {letra}
          </Text>
        ))}
      </View>
      {semanasDelMes(mes).map((semana, indice) => (
        <View key={indice} style={styles.fila}>
          {semana.map(dia)}
        </View>
      ))}
      <View style={styles.botones}>
        {permitida(hoy()) && <BotonTexto titulo="Hoy" plano onPress={() => onElegir(hoy())} />}
        <BotonTexto titulo="Cancelar" plano onPress={onCerrar} />
      </View>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  fila: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
  },
  flecha: {
    width: 40,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mes: {
    flex: 1,
    fontFamily: fuentes.titular,
    fontSize: 17,
    textAlign: 'center',
    color: colores.texto,
  },
  letra: {
    flex: 1,
    fontFamily: fuentes.negrita,
    fontSize: 13,
    textAlign: 'center',
    color: colores.textoSuave,
  },
  celda: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 14,
  },
  hoy: {
    borderColor: colores.primarioMedio,
  },
  elegido: {
    borderColor: colores.primario,
    backgroundColor: colores.primario,
  },
  dia: {
    fontFamily: fuentes.seminegrita,
    fontSize: 15,
    color: colores.texto,
  },
  inactivo: {
    color: colores.primarioMedio,
  },
  textoElegido: {
    color: colores.claro,
  },
  botones: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});
