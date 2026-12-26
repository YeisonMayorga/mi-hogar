import { QueryClient, useQuery } from '@tanstack/react-query';
import { useUpdates } from 'expo-updates';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/boton';
import { BotonTexto } from '@/components/boton-texto';
import { BarraAvance } from '@/components/graficas';
import { InsigniaIcono } from '@/components/icono';
import { Ventana } from '@/components/ventana';
import {
  buscarActualizacion,
  instalarApk,
  instalarCambios,
  sePuedeActualizar,
  type Actualizacion,
} from '@/lib/actualizaciones';
import { useBloqueo } from '@/lib/bloqueo';
import { mensajeError } from '@/lib/errores';
import { colores, fuentes } from '@/lib/tema';

const CADA_MS = 6 * 60 * 60 * 1000;

// Aparte de los datos de la cuenta, que se refrescan con cada cambio y se borran al salir
const cliente = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

// Busca al abrir la app y, si sigue abierta, al volver a ella después de 6 horas
export function useActualizacion() {
  return useQuery(
    {
      queryKey: ['actualizacion'],
      queryFn: buscarActualizacion,
      enabled: sePuedeActualizar,
      staleTime: CADA_MS,
      gcTime: Infinity,
    },
    cliente,
  );
}

// Avisa sola cuando hay una versión nueva. "Después" la oculta hasta la próxima búsqueda
export function AvisoDeActualizacion() {
  const { data, dataUpdatedAt } = useActualizacion();
  const { bloqueada, cargando } = useBloqueo();
  const [pospuesta, setPospuesta] = useState(0);

  if (!data || bloqueada || cargando || pospuesta === dataUpdatedAt) return null;
  return <VentanaDeActualizacion nueva={data} onCerrar={() => setPospuesta(dataUpdatedAt)} />;
}

function VentanaDeActualizacion({
  nueva,
  onCerrar,
}: {
  nueva: Actualizacion;
  onCerrar: () => void;
}) {
  const { downloadProgress = 0 } = useUpdates();
  const [avanceApk, setAvanceApk] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string>();
  const esApk = nueva.tipo === 'APK';

  async function actualizar() {
    setCargando(true);
    setError(undefined);
    try {
      if (esApk) await instalarApk(nueva, setAvanceApk);
      else await instalarCambios();
    } catch (fallo) {
      setError(mensajeError(fallo));
    }
    // Se llega aquí si algo falló o si se canceló la instalación
    setCargando(false);
  }

  return (
    <Ventana onCerrar={() => !cargando && onCerrar()}>
      <InsigniaIcono nombre="system-update" />
      <Text accessibilityRole="header" style={styles.titulo}>
        {esApk ? `Ya está la versión ${nueva.version}` : 'Hay una actualización'}
      </Text>
      {nueva.novedades !== '' && <Text style={styles.novedades}>{nueva.novedades}</Text>}
      <Text style={styles.nota}>
        {esApk
          ? `Se descargan ${Math.ceil(nueva.tamano / 1_000_000)} MB. Cuando Android pregunte, toca "Instalar". No pierdes tus datos.`
          : 'La app se reinicia en unos segundos. No pierdes tus datos.'}
      </Text>
      {error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      <View style={styles.botones}>
        {cargando && <BarraAvance proporcion={esApk ? avanceApk : downloadProgress} />}
        <Boton titulo="Actualizar" icono="download" cargando={cargando} onPress={actualizar} />
        {!cargando && <BotonTexto titulo="Después" plano onPress={onCerrar} />}
      </View>
    </Ventana>
  );
}

const styles = StyleSheet.create({
  titulo: {
    fontFamily: fuentes.titular,
    fontSize: 20,
    textAlign: 'center',
    color: colores.texto,
  },
  novedades: {
    alignSelf: 'stretch',
    fontFamily: fuentes.media,
    fontSize: 15,
    lineHeight: 22,
    color: colores.texto,
  },
  nota: {
    fontFamily: fuentes.normal,
    fontSize: 14,
    lineHeight: 20,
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
    gap: 8,
    marginTop: 10,
  },
});
