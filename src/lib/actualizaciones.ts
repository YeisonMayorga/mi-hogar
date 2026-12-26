import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import * as Updates from 'expo-updates';

import { esMasNueva } from '@/lib/calculos';
import { ErrorApp } from '@/lib/errores';

// Los APK se publican como "releases" del repositorio, que debe seguir siendo público
const ULTIMO_APK = 'https://api.github.com/repos/YeisonMayorga/mi-hogar/releases/latest';
const NOMBRE_APK = 'mi-hogar.apk';
const ESPERA_MS = 10_000;
const PERMISO_DE_LECTURA = 1; // Intent.FLAG_GRANT_READ_URI_PERMISSION

export const VERSION = Constants.expoConfig?.version ?? '';

export type Actualizacion =
  // Se descarga y la app se reinicia
  | { tipo: 'APP'; novedades: string }
  // Trae cambios nativos: Android pide confirmar la instalación
  | { tipo: 'APK'; novedades: string; version: string; url: string; tamano: number };

type Publicacion = {
  tag_name: string;
  body: string | null;
  assets: { name: string; browser_download_url: string; size: number }[];
};

async function buscarApk(): Promise<Actualizacion | null> {
  const cancelar = new AbortController();
  const reloj = setTimeout(() => cancelar.abort(), ESPERA_MS);
  try {
    const respuesta = await fetch(ULTIMO_APK, { signal: cancelar.signal });
    // Todavía no se ha publicado ninguno
    if (respuesta.status === 404) return null;
    if (!respuesta.ok) throw new Error(`GitHub respondió ${respuesta.status}`);
    const { tag_name, body, assets } = (await respuesta.json()) as Publicacion;
    const version = tag_name.replace(/^v/, '');
    const apk = assets.find(({ name }) => name === NOMBRE_APK);
    if (!apk || !esMasNueva(version, VERSION)) return null;
    return {
      tipo: 'APK',
      novedades: body?.trim() ?? '',
      version,
      url: apk.browser_download_url,
      tamano: apk.size,
    };
  } finally {
    clearTimeout(reloj);
  }
}

async function buscarCambios(): Promise<Actualizacion | null> {
  const { isAvailable, manifest } = await Updates.checkForUpdateAsync();
  if (!isAvailable) return null;
  const extra = 'extra' in manifest ? manifest.extra?.expoClient?.extra : undefined;
  return { tipo: 'APP', novedades: typeof extra?.novedades === 'string' ? extra.novedades : '' };
}

// En Expo Go y en desarrollo no hay nada que actualizar
export const sePuedeActualizar = Updates.isEnabled && !__DEV__;

// Un APK nuevo ya trae los demás cambios, así que va primero.
// Si falla una de las dos búsquedas, la otra todavía sirve.
export async function buscarActualizacion(): Promise<Actualizacion | null> {
  const [apk, cambios] = await Promise.allSettled([buscarApk(), buscarCambios()]);
  if (apk.status === 'fulfilled' && apk.value) return apk.value;
  if (cambios.status === 'fulfilled' && cambios.value) return cambios.value;
  if (apk.status === 'rejected') throw apk.reason;
  if (cambios.status === 'rejected') throw cambios.reason;
  return null;
}

export async function instalarCambios() {
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
}

export async function instalarApk(
  { version, url, tamano }: Extract<Actualizacion, { tipo: 'APK' }>,
  alAvanzar: (proporcion: number) => void,
) {
  const archivo = new File(Paths.cache, `mi-hogar-${version}.apk`);
  // Si ya se descargó y la persona canceló la instalación, no se descarga otra vez
  if (!archivo.exists || archivo.size !== tamano) {
    for (const viejo of Paths.cache.list()) {
      if (viejo instanceof File && viejo.name.endsWith('.apk')) viejo.delete();
    }
    const descarga = File.createDownloadTask(url, archivo, {
      onProgress: ({ bytesWritten }) => alAvanzar(Math.min(bytesWritten / tamano, 1)),
    });
    await descarga.downloadAsync();
    if (archivo.size !== tamano) {
      throw new ErrorApp('La descarga quedó incompleta. Intenta de nuevo.');
    }
  }
  alAvanzar(1);
  // Android solo la instala si tiene la misma firma que la app actual
  await startActivityAsync('android.intent.action.VIEW', {
    data: archivo.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: PERMISO_DE_LECTURA,
  });
}
