import { useEffect, useState, useSyncExternalStore } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import {
  alCambiarDialogo,
  cerrarDialogo,
  dialogoActual,
  type DatosDialogo,
} from '@/components/confirmar';
import { Icono } from '@/components/icono';
import { Ventana } from '@/components/ventana';
import { useBloqueo } from '@/lib/bloqueo';
import { mensajeError } from '@/lib/errores';
import { colores, fuentes } from '@/lib/tema';

export function Dialogo() {
  const dialogo = useSyncExternalStore(alCambiarDialogo, dialogoActual);
  const { bloqueada } = useBloqueo();

  // Una pregunta abierta no debe quedar encima de la pantalla del PIN
  useEffect(() => {
    if (bloqueada) cerrarDialogo();
  }, [bloqueada]);

  return dialogo && <Pregunta key={dialogo.titulo} dialogo={dialogo} />;
}

function Pregunta({ dialogo }: { dialogo: DatosDialogo }) {
  const { titulo, detalle, icono, peligro, accion, alConfirmar } = dialogo;
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string>();

  async function aceptar() {
    if (!alConfirmar) {
      cerrarDialogo();
      return;
    }
    setCargando(true);
    setError(undefined);
    try {
      await alConfirmar();
      // La acción pudo abrir otra ventana
      if (dialogoActual() === dialogo) cerrarDialogo();
    } catch (fallo) {
      setError(mensajeError(fallo));
      setCargando(false);
    }
  }

  function cancelar() {
    if (!cargando) cerrarDialogo();
  }

  return (
    <Ventana onCerrar={cancelar}>
      <View style={[styles.circulo, peligro && styles.circuloPeligro]}>
        <Icono
          nombre={icono}
          tamano={30}
          color={peligro ? colores.negativo : colores.primario}
        />
      </View>
      <Text accessibilityRole="header" style={styles.titulo}>
        {titulo}
      </Text>
      <Text style={styles.detalle}>{detalle}</Text>
      {error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      <View style={styles.botones}>
        <Boton titulo={accion} peligro={peligro} cargando={cargando} onPress={aceptar} />
        {alConfirmar && <BotonTexto titulo="Cancelar" plano onPress={cancelar} />}
      </View>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  circulo: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    borderRadius: 32,
    backgroundColor: colores.primarioSuave,
  },
  circuloPeligro: {
    backgroundColor: colores.negativoSuave,
  },
  titulo: {
    fontFamily: fuentes.titular,
    fontSize: 20,
    textAlign: 'center',
    color: colores.texto,
  },
  detalle: {
    fontFamily: fuentes.normal,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    color: colores.textoSuave,
  },
  error: {
    fontFamily: fuentes.seminegrita,
    fontSize: 14,
    textAlign: 'center',
    color: colores.negativo,
  },
  botones: {
    alignSelf: 'stretch',
    gap: 4,
    marginTop: 10,
  },
});
