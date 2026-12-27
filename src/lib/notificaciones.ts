import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

import { avisosDe, avisosDeFijos, avisosAtrasados, avisosDeLectura } from '@/lib/calculos';
import { registrarDispositivo } from '@/lib/dispositivo';
import { formatoPesos } from '@/lib/dinero';
import { ErrorApp } from '@/lib/errores';
import { aFechaIso, formatoFecha } from '@/lib/fechas';
import { PREDETERMINADO, sonidoElegido, type Sonido } from '@/lib/sonidos';
import type { Fijo, Recordatorio } from '@/lib/tipos';

const CANALES = {
  recordatorios: 'Recordatorios, ingresos y gastos fijos',
  energia: 'Lectura diaria de energía',
  hogar: 'Gastos del hogar',
};
type Canal = keyof typeof CANALES;

// Android permite unas 500 alarmas por app; se deja margen, también para las de energía
const MAX_AVISOS = 200;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Android no deja cambiar el sonido de un canal ya creado: hay uno por cada sonido elegido
const idDeCanal = (canal: Canal, sonido: Sonido) =>
  sonido === PREDETERMINADO ? canal : `${canal}-${sonido}`;

async function crearCanal(canal: Canal, sonido: Sonido) {
  const id = idDeCanal(canal, sonido);
  await Notifications.setNotificationChannelAsync(id, {
    name: CANALES[canal],
    // eslint-disable-next-line import/namespace -- existe, pero la regla no lo detecta
    importance: Notifications.AndroidImportance.HIGH,
    ...(sonido !== PREDETERMINADO && { sound: `${sonido}.wav` }),
  });
  return id;
}

async function borrarCanalesViejos(canal: Canal, actual: string) {
  const existentes = await Notifications.getNotificationChannelsAsync();
  for (const { id } of existentes) {
    if (id !== actual && (id === canal || id.startsWith(`${canal}-`))) {
      await Notifications.deleteNotificationChannelAsync(id);
    }
  }
}

export async function hayPermisoDeAvisos() {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function pedirPermisoDeAvisos() {
  // En Android 13 o superior el permiso solo se puede pedir si ya existe un canal
  await crearCanal('recordatorios', sonidoElegido());
  return (await Notifications.requestPermissionsAsync()).granted;
}

type Aviso = { id: string; aviso: Date; title: string; body: string };

function avisosDeEnergia(desde: Date): Aviso[] {
  return avisosDeLectura(desde).map((aviso) => ({
    id: `energia-${aviso.getTime()}`,
    aviso,
    title: 'Lectura de energía',
    body: 'Registra la lectura de hoy del contador para ver cuánto consumieron.',
  }));
}

function avisosDePagos(recordatorios: Recordatorio[], fijos: Fijo[], desde: Date): Aviso[] {
  const deRecordatorios = recordatorios
    .filter((recordatorio) => recordatorio.activo)
    .flatMap((recordatorio) =>
      avisosDe(recordatorio, desde).map(({ aviso, pago }) => ({
        id: `recordatorio-${recordatorio.id}-${aviso.getTime()}`,
        aviso,
        title: recordatorio.titulo,
        body: `Fecha de pago: ${formatoFecha(aFechaIso(pago))}`,
      })),
    );
  const deFijos = avisosDeFijos(fijos, desde).map(({ fijo, esHoy, aviso }) => ({
    id: `fijo-${fijo.id}-${aviso.getTime()}`,
    aviso,
    ...(fijo.tipo === 'INGRESO'
      ? {
          title: `Hoy debe llegar: ${fijo.nombre}`,
          body: `${formatoPesos(fijo.monto)}. Márcalo como recibido cuando lo tengas.`,
        }
      : {
          title: `${esHoy ? 'Hoy' : 'Mañana'} vence: ${fijo.nombre}`,
          body: `${formatoPesos(fijo.monto)}. ${fijo.hogar_id ? 'Gasto fijo del hogar' : 'Gasto fijo personal'}.`,
        }),
  }));
  return [...deRecordatorios, ...deFijos];
}

// Las sincronizaciones van una tras otra para no duplicar avisos
function crearCola() {
  let cola: Promise<unknown> = Promise.resolve();
  return (tarea: () => Promise<void>) => {
    const resultado = cola.then(tarea);
    cola = resultado.catch(() => {});
    return resultado;
  };
}

const enCola = crearCola();
// Aparte, porque usa internet y no debe demorar los avisos locales
const enColaDeRed = crearCola();

export function cancelarAvisos() {
  return enCola(() => Notifications.cancelAllScheduledNotificationsAsync());
}

export function programarAvisos(
  recordatorios: Recordatorio[],
  fijos: Fijo[],
  conContador: boolean,
  sonido: Sonido,
) {
  return enCola(async () => {
    if (!(await hayPermisoDeAvisos())) {
      await Notifications.cancelAllScheduledNotificationsAsync();
      return;
    }
    const canalEnergia = await crearCanal('energia', sonido);
    const canalRecordatorios = await crearCanal('recordatorios', sonido);

    const ahora = new Date();
    // Los atrasados se buscan solo entre los de hoy: "Mañana vence" ya no sería cierto otro día
    const inicioDelDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    const enLista = new Set(
      (await Notifications.getAllScheduledNotificationsAsync()).map(({ identifier }) => identifier),
    );
    const grupos = [
      {
        channelId: canalEnergia,
        limite: Infinity,
        avisosDesde: (desde: Date) => (conContador ? avisosDeEnergia(desde) : []),
      },
      {
        channelId: canalRecordatorios,
        limite: MAX_AVISOS,
        avisosDesde: (desde: Date) => avisosDePagos(recordatorios, fijos, desde),
      },
    ].map(({ channelId, limite, avisosDesde }) => ({
      channelId,
      atrasados: avisosAtrasados(avisosDesde(inicioDelDia), enLista, ahora),
      futuros: avisosDesde(ahora)
        .sort((a, b) => a.aviso.getTime() - b.aviso.getTime())
        .slice(0, limite),
    }));

    // Antes de cancelar, para no perderlos si la app se cierra a mitad de camino.
    // Con el mismo identificador, Android reemplaza el aviso en lugar de repetirlo.
    for (const { channelId, atrasados } of grupos) {
      for (const { id, title, body } of atrasados) {
        await Notifications.scheduleNotificationAsync({
          identifier: id,
          content: { title, body },
          trigger: { channelId },
        });
      }
    }
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { channelId, futuros } of grupos) {
      for (const { id, aviso, title, body } of futuros) {
        await Notifications.scheduleNotificationAsync({
          identifier: id,
          content: { title, body },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: aviso,
            channelId,
          },
        });
      }
    }
    await borrarCanalesViejos('energia', canalEnergia);
    await borrarCanalesViejos('recordatorios', canalRecordatorios);
  });
}

// Permite que lleguen los avisos de gastos que registran otros miembros.
// Falla en Expo Go y si la app se generó sin las credenciales de Firebase.
export function recibirAvisosDelHogar(sonido: Sonido) {
  return enColaDeRed(async () => {
    const canal = await crearCanal('hogar', sonido);
    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    });
    await registrarDispositivo(token, canal);
    // Solo después: si llega un aviso para un canal borrado, Android no lo muestra
    await borrarCanalesViejos('hogar', canal);
  });
}

export async function enviarAvisoDePrueba(sonido: Sonido) {
  if (!(await pedirPermisoDeAvisos())) {
    throw new ErrorApp('Primero permite los avisos de Mi Hogar en los ajustes del celular.');
  }
  const channelId = await crearCanal('recordatorios', sonido);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Mi Hogar', body: 'Así se verán y sonarán tus avisos.' },
    trigger: { channelId },
  });
}
