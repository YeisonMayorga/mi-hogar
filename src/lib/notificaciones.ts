import * as Notifications from 'expo-notifications';

import { avisosDe } from '@/lib/calculos';
import { aFechaIso, formatoFecha } from '@/lib/fechas';
import type { Recordatorio } from '@/lib/tipos';

const CANAL = 'recordatorios';
// Android permite unas 500 alarmas por app; se deja margen
const MAX_AVISOS = 200;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function hayPermisoDeAvisos() {
  return (await Notifications.getPermissionsAsync()).granted;
}

export async function pedirPermisoDeAvisos() {
  // En Android 13 o superior el permiso solo se puede pedir si ya existe un canal
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Recordatorios de pago',
    // eslint-disable-next-line import/namespace -- existe, pero la regla no lo detecta
    importance: Notifications.AndroidImportance.HIGH,
  });
  return (await Notifications.requestPermissionsAsync()).granted;
}

// Las sincronizaciones van una tras otra para no duplicar avisos
let cola: Promise<unknown> = Promise.resolve();

function enCola(tarea: () => Promise<void>) {
  const resultado = cola.then(tarea);
  cola = resultado.catch(() => {});
  return resultado;
}

export function cancelarAvisos() {
  return enCola(() => Notifications.cancelAllScheduledNotificationsAsync());
}

export function programarAvisos(recordatorios: Recordatorio[]) {
  return enCola(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!(await hayPermisoDeAvisos())) return;

    const ahora = new Date();
    const avisos = recordatorios
      .filter((recordatorio) => recordatorio.activo)
      .flatMap((recordatorio) =>
        avisosDe(recordatorio, ahora).map((aviso) => ({ ...aviso, titulo: recordatorio.titulo })),
      )
      .sort((a, b) => a.aviso.getTime() - b.aviso.getTime())
      .slice(0, MAX_AVISOS);

    for (const { titulo, pago, aviso } of avisos) {
      await Notifications.scheduleNotificationAsync({
        content: { title: titulo, body: `Fecha de pago: ${formatoFecha(aFechaIso(pago))}` },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: aviso,
          channelId: CANAL,
        },
      });
    }
  });
}
